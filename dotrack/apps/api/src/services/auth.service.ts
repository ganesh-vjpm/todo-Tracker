import db from '../config/db';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import type { AuthTokens } from '@dotrack/shared';
import { MAX_SESSIONS } from '@dotrack/shared';
import { sendPasswordReset } from './email.service';
import { seedDefaultCategories } from './user.service';

// ─── Signup ──────────────────────────────────────────────────────────────────

export async function signup(body: { name: string; email: string; password: string; timezone: string }) {
  const exists = await db('users').where({ email: body.email }).first();
  if (exists) throw Object.assign(new Error('Email already in use'), { status: 409 });

  const hashed = await bcrypt.hash(body.password, 12);
  const [user] = await db('users').insert({
    name: body.name,
    email: body.email,
    password_hash: hashed,
    timezone: body.timezone,
  }).returning(['id', 'name', 'email', 'timezone', 'onboarding_completed', 'created_at']);

  const tokens = await issueTokens(user.id);
  // CAT-08: seed default categories for new user
  await seedDefaultCategories(user.id);
  return { user, tokens };
}

// ─── Login (SEC-02: lockout after 5 failed attempts) ─────────────────────────

export async function login(body: { email: string; password: string; totp_code?: string }): Promise<{ user: object; tokens: AuthTokens; requires_2fa?: boolean }> {
  const user = await db('users').where({ email: body.email }).first();
  if (!user) throw Object.assign(new Error('Invalid credentials'), { status: 401 });

  // SEC-02: check lockout
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    const mins = Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / 60000);
    throw Object.assign(new Error(`Account locked. Try again in ${mins} minute(s).`), { status: 423 });
  }

  const valid = await bcrypt.compare(body.password, user.password_hash);
  if (!valid) {
    const attempts = (user.failed_login_attempts ?? 0) + 1;
    const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
    await db('users').where({ id: user.id }).update({
      failed_login_attempts: attempts,
      ...(lockedUntil ? { locked_until: lockedUntil } : {}),
    });
    const msg = attempts >= 5
      ? 'Too many failed attempts. Account locked for 15 minutes.'
      : 'Invalid credentials';
    throw Object.assign(new Error(msg), { status: 401 });
  }

  // Reset failed attempts on success
  await db('users').where({ id: user.id }).update({
    failed_login_attempts: 0,
    locked_until: null,
    last_active_at: new Date(),
  });

  // AUTH-15: 2FA check
  if (user.two_fa_enabled) {
    if (!body.totp_code) {
      // Signal client to show 2FA input — don't issue tokens yet
      return { user: { id: user.id }, tokens: null as unknown as AuthTokens, requires_2fa: true };
    }
    const speakeasy = require('speakeasy');
    const valid2fa = speakeasy.totp.verify({
      secret: user.two_fa_secret,
      encoding: 'base32',
      token: body.totp_code,
      window: 1,
    });
    if (!valid2fa) {
      throw Object.assign(new Error('Invalid 2FA code'), { status: 401 });
    }
  }

  const tokens = await issueTokens(user.id);
  const { password_hash: _, two_fa_secret: __, ...safeUser } = user;
  return { user: safeUser, tokens };
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logout(userId: string, token: string): Promise<void> {
  await db('sessions').where({ user_id: userId, token }).delete();
}

export async function logoutAll(userId: string): Promise<void> {
  await db('sessions').where({ user_id: userId }).delete();
}

// ─── Password reset ───────────────────────────────────────────────────────────

export async function forgotPassword(email: string): Promise<void> {
  const user = await db('users').where({ email }).first();
  if (!user) return; // Do not reveal whether account exists

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await db('password_reset_tokens')
    .insert({ user_id: user.id, token, expires_at: expiresAt })
    .onConflict('user_id')
    .merge();

  // Send password reset email
  await sendPasswordReset(user.email, user.name, token).catch((err) =>
    console.error('[Auth] Failed to send password reset email:', err)
  );
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const record = await db('password_reset_tokens').where({ token }).first();
  if (!record) throw Object.assign(new Error('Invalid or expired reset token'), { status: 400 });

  if (new Date(record.expires_at) < new Date()) {
    await db('password_reset_tokens').where({ token }).delete();
    throw Object.assign(new Error('Reset token has expired'), { status: 400 });
  }

  const hashed = await bcrypt.hash(newPassword, 12);
  await db('users').where({ id: record.user_id }).update({ password_hash: hashed, updated_at: new Date() });
  await db('password_reset_tokens').where({ token }).delete();
  await db('sessions').where({ user_id: record.user_id }).delete();
}

// ─── Token refresh ────────────────────────────────────────────────────────────

export async function refreshToken(refreshTkn: string): Promise<AuthTokens> {
  const payload = verifyRefreshToken(refreshTkn);
  const userId = payload.sub as string;

  const session = await db('sessions').where({ user_id: userId, token: refreshTkn }).first();
  if (!session) throw Object.assign(new Error('Session not found or revoked'), { status: 401 });

  // AUTH-16: session inactivity check (30 days)
  const inactiveSince = new Date(session.last_active_at ?? session.created_at);
  const daysSinceActive = (Date.now() - inactiveSince.getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceActive > 30) {
    await db('sessions').where({ id: session.id }).delete();
    throw Object.assign(new Error('Session expired due to inactivity'), { status: 401 });
  }

  if (new Date(session.expires_at) < new Date()) {
    await db('sessions').where({ id: session.id }).delete();
    throw Object.assign(new Error('Session expired'), { status: 401 });
  }

  await db('sessions').where({ id: session.id }).delete();
  return issueTokens(userId);
}

// ─── Sessions ─────────────────────────────────────────────────────────────────

export async function getSessions(userId: string) {
  return db('sessions')
    .where({ user_id: userId })
    .orderBy('created_at', 'desc')
    .select('id', 'device_info', 'created_at', 'last_active_at', 'expires_at');
}

export async function revokeSession(userId: string, sessionId: string): Promise<void> {
  const session = await db('sessions').where({ id: sessionId, user_id: userId }).first();
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  await db('sessions').where({ id: sessionId }).delete();
}

// ─── 2FA (AUTH-15) ────────────────────────────────────────────────────────────

export async function setup2FA(userId: string): Promise<{ secret: string; qrCodeUrl: string; otpauthUrl: string }> {
  const speakeasy = require('speakeasy');
  const QRCode = require('qrcode');

  const user = await db('users').where({ id: userId }).first();
  const secret = speakeasy.generateSecret({ name: `DoTrack (${user.email})`, length: 32 });

  // Store secret temporarily (not yet enabled until verified)
  await db('users').where({ id: userId }).update({ two_fa_secret: secret.base32 });

  const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
  return { secret: secret.base32, qrCodeUrl, otpauthUrl: secret.otpauth_url };
}

export async function verify2FA(userId: string, totpCode: string): Promise<{ backupCodes: string[] }> {
  const speakeasy = require('speakeasy');
  const user = await db('users').where({ id: userId }).first();

  if (!user.two_fa_secret) throw Object.assign(new Error('2FA not set up yet'), { status: 400 });

  const valid = speakeasy.totp.verify({
    secret: user.two_fa_secret,
    encoding: 'base32',
    token: totpCode,
    window: 1,
  });
  if (!valid) throw Object.assign(new Error('Invalid 2FA code'), { status: 400 });

  // Enable 2FA and generate backup codes
  await db('users').where({ id: userId }).update({ two_fa_enabled: true });
  return { backupCodes: await generateBackupCodes(userId) };
}

export async function disable2FA(userId: string, password: string): Promise<void> {
  const user = await db('users').where({ id: userId }).first();
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw Object.assign(new Error('Invalid password'), { status: 401 });

  await db('users').where({ id: userId }).update({ two_fa_enabled: false, two_fa_secret: null });
  await db('recovery_codes').where({ user_id: userId }).delete();
}

// ─── AUTH-04: Backup / Recovery codes ────────────────────────────────────────

async function generateBackupCodes(userId: string): Promise<string[]> {
  // Delete old codes first
  await db('recovery_codes').where({ user_id: userId }).delete();

  const codes: string[] = [];
  const inserts = [];
  for (let i = 0; i < 10; i++) {
    // Format: XXXX-XXXX (8 chars)
    const code = `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    codes.push(code);
    inserts.push({ user_id: userId, code_hash: await bcrypt.hash(code, 10) });
  }
  await db('recovery_codes').insert(inserts);
  return codes; // Return plain codes ONCE — never stored in plain text
}

export async function regenerateBackupCodes(userId: string, password: string): Promise<string[]> {
  const user = await db('users').where({ id: userId }).first();
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw Object.assign(new Error('Invalid password'), { status: 401 });
  return generateBackupCodes(userId);
}

export async function verifyBackupCode(userId: string, code: string): Promise<AuthTokens> {
  const records = await db('recovery_codes').where({ user_id: userId, used: false });
  let matched: { id: string } | null = null;

  for (const r of records) {
    if (await bcrypt.compare(code.toUpperCase(), r.code_hash)) {
      matched = r;
      break;
    }
  }
  if (!matched) throw Object.assign(new Error('Invalid or already-used recovery code'), { status: 401 });

  await db('recovery_codes').where({ id: matched.id }).update({ used: true, used_at: new Date() });
  return issueTokens(userId);
}

// ─── AUTH-08/09: Avatar upload ────────────────────────────────────────────────

export async function uploadAvatar(userId: string, fileBuffer: Buffer, mimeType: string): Promise<string> {
  const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
  const { env } = require('../config/env');

  if (!env.S3_BUCKET || !env.AWS_ACCESS_KEY_ID) {
    // Fallback: store as base64 data URL when S3 not configured (dev only)
    const dataUrl = `data:${mimeType};base64,${fileBuffer.toString('base64')}`;
    await db('users').where({ id: userId }).update({ avatar_url: dataUrl });
    return dataUrl;
  }

  const s3 = new S3Client({ region: env.AWS_REGION, credentials: { accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY } });
  const key = `avatars/${userId}/${Date.now()}.${mimeType.split('/')[1]}`;

  await s3.send(new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
    Body: fileBuffer,
    ContentType: mimeType,
  }));

  const url = `https://${env.S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
  await db('users').where({ id: userId }).update({ avatar_url: url });
  return url;
}

// ─── Token issuance ───────────────────────────────────────────────────────────

async function issueTokens(userId: string): Promise<AuthTokens> {
  const accessToken = signAccessToken(userId);
  const newRefreshToken = signRefreshToken(userId);

  const sessions = await db('sessions').where({ user_id: userId }).orderBy('created_at', 'asc');
  if (sessions.length >= MAX_SESSIONS) {
    const surplus = sessions.slice(0, sessions.length - MAX_SESSIONS + 1);
    await db('sessions').whereIn('id', surplus.map((s: { id: string }) => s.id)).delete();
  }

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const deviceInfo = 'web'; // Extend later with user-agent parsing
  await db('sessions').insert({
    user_id: userId,
    token: newRefreshToken,
    expires_at: expiresAt,
    device_info: deviceInfo,
    last_active_at: new Date(),
  });

  return { accessToken, refreshToken: newRefreshToken, expiresIn: 900 };
}
