import type { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service';

export async function signup(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.signup(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.login(req.body);
    if (result.requires_2fa) {
      return res.status(200).json({ success: true, requires_2fa: true, data: { userId: (result.user as { id: string }).id } });
    }
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.logout(req.user!.id, req.token!);
    res.json({ success: true, message: 'Logged out' });
  } catch (err) { next(err); }
}

export async function logoutAll(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.logoutAll(req.user!.id);
    res.json({ success: true, message: 'Logged out from all devices' });
  } catch (err) { next(err); }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.forgotPassword(req.body.email);
    res.json({ success: true, message: 'Reset link sent if account exists' });
  } catch (err) { next(err); }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.resetPassword(req.body.token, req.body.password);
    res.json({ success: true, message: 'Password reset successful' });
  } catch (err) { next(err); }
}

export async function refreshToken(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.refreshToken(req.body.refreshToken);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

// ─── Sessions (SET-13) ────────────────────────────────────────────────────────

export async function getSessions(req: Request, res: Response, next: NextFunction) {
  try {
    const sessions = await authService.getSessions(req.user!.id);
    res.json({ success: true, data: sessions });
  } catch (err) { next(err); }
}

export async function revokeSession(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.revokeSession(req.user!.id, req.params.sessionId);
    res.json({ success: true, message: 'Session revoked' });
  } catch (err) { next(err); }
}

// ─── 2FA (AUTH-15) ────────────────────────────────────────────────────────────

export async function setup2FA(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.setup2FA(req.user!.id);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

export async function verify2FA(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.verify2FA(req.user!.id, req.body.totp_code);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

export async function disable2FA(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.disable2FA(req.user!.id, req.body.password);
    res.json({ success: true, message: '2FA disabled' });
  } catch (err) { next(err); }
}

// ─── AUTH-04: Backup codes ────────────────────────────────────────────────────

export async function regenerateBackupCodes(req: Request, res: Response, next: NextFunction) {
  try {
    const codes = await authService.regenerateBackupCodes(req.user!.id, req.body.password);
    res.json({ success: true, data: { codes } });
  } catch (err) { next(err); }
}

export async function verifyBackupCode(req: Request, res: Response, next: NextFunction) {
  try {
    const tokens = await authService.verifyBackupCode(req.body.userId, req.body.code);
    res.json({ success: true, data: tokens });
  } catch (err) { next(err); }
}

// ─── AUTH-08: Avatar upload ───────────────────────────────────────────────────

export async function uploadAvatar(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) throw Object.assign(new Error('No file uploaded'), { status: 400 });

    const { buffer, mimetype, size } = req.file;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(mimetype)) throw Object.assign(new Error('Only JPG, PNG, WebP allowed'), { status: 400 });
    if (size > 5 * 1024 * 1024) throw Object.assign(new Error('File exceeds 5MB limit'), { status: 400 });

    const url = await authService.uploadAvatar(req.user!.id, buffer, mimetype);
    res.json({ success: true, data: { avatar_url: url } });
  } catch (err) { next(err); }
}
