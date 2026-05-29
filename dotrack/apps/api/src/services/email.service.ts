import { env } from '../config/env';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

// ─── Transport: SendGrid or SMTP ─────────────────────────────────────────────

async function send(opts: EmailOptions): Promise<void> {
  if (env.SENDGRID_API_KEY) {
    await sendViaSendGrid(opts);
  } else if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    await sendViaSMTP(opts);
  } else {
    // Dev fallback — log to console so emails are visible during development
    console.log('\n📧 [Email — not configured, logging to console]');
    console.log(`  To:      ${opts.to}`);
    console.log(`  Subject: ${opts.subject}`);
    console.log(`  Body:    ${opts.text ?? opts.html.replace(/<[^>]+>/g, '').trim().slice(0, 300)}`);
    console.log('─'.repeat(60));
  }
}

async function sendViaSendGrid(opts: EmailOptions): Promise<void> {
  const sgMail = require('@sendgrid/mail');
  sgMail.setApiKey(env.SENDGRID_API_KEY!);
  await sgMail.send({
    to: opts.to,
    from: { email: env.FROM_EMAIL, name: env.FROM_NAME },
    subject: opts.subject,
    html: opts.html,
    text: opts.text ?? stripHtml(opts.html),
  });
}

async function sendViaSMTP(opts: EmailOptions): Promise<void> {
  const nodemailer = require('nodemailer');
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: parseInt(env.SMTP_PORT ?? '587', 10),
    secure: env.SMTP_SECURE === 'true',
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: `"${env.FROM_NAME}" <${env.FROM_EMAIL}>`,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text ?? stripHtml(opts.html),
  });
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// ─── Base HTML wrapper ────────────────────────────────────────────────────────

function baseTemplate(content: string, title: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; background: #f5f6fa; font-family: system-ui, -apple-system, sans-serif; }
    .wrapper { max-width: 560px; margin: 40px auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: #1a1a2e; padding: 28px 32px; text-align: center; }
    .logo { color: #4f46e5; font-size: 24px; font-weight: 800; margin: 0; }
    .body { padding: 32px; color: #374151; font-size: 15px; line-height: 1.6; }
    .body h2 { color: #1a1a2e; font-size: 20px; margin: 0 0 12px; }
    .body p { margin: 0 0 16px; }
    .btn { display: inline-block; padding: 13px 28px; background: #4f46e5; color: #fff !important; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 15px; margin: 8px 0; }
    .btn-green { background: #059669; }
    .btn-amber { background: #d97706; }
    .card { background: #f9fafb; border: 1.5px solid #e5e7eb; border-radius: 10px; padding: 16px; margin: 16px 0; }
    .card-title { font-weight: 700; color: #1a1a2e; font-size: 14px; margin: 0 0 6px; }
    .card-body { color: #6b7280; font-size: 13px; margin: 0; }
    .tag { display: inline-block; background: #eef2ff; color: #4f46e5; border-radius: 20px; padding: 2px 10px; font-size: 12px; font-weight: 600; margin-right: 6px; }
    .tag-amber { background: #fffbeb; color: #d97706; }
    .tag-red { background: #fef2f2; color: #dc2626; }
    .footer { padding: 20px 32px; border-top: 1px solid #f3f4f6; color: #9ca3af; font-size: 12px; text-align: center; }
    .footer a { color: #4f46e5; text-decoration: none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <p class="logo">🎯 DoTrack</p>
    </div>
    <div class="body">
      ${content}
    </div>
    <div class="footer">
      <p>You're receiving this because you have an active DoTrack account.</p>
      <p><a href="${env.WEB_URL}/settings">Manage notifications</a> · <a href="${env.WEB_URL}">Open DoTrack</a></p>
    </div>
  </div>
</body>
</html>`;
}

// ─── Email Templates ──────────────────────────────────────────────────────────

// AUTH-03: Password reset
export async function sendPasswordReset(to: string, name: string, token: string): Promise<void> {
  const link = `${env.WEB_URL}/reset-password?token=${token}`;
  await send({
    to,
    subject: 'Reset your DoTrack password',
    html: baseTemplate(`
      <h2>Reset your password</h2>
      <p>Hi ${name},</p>
      <p>We received a request to reset your DoTrack password. Click the button below to set a new password.</p>
      <p style="text-align:center;">
        <a href="${link}" class="btn">Reset password</a>
      </p>
      <p style="font-size:13px;color:#9ca3af;">This link expires in <strong>1 hour</strong>. If you didn't request a reset, ignore this email — your password won't change.</p>
      <p style="font-size:13px;color:#9ca3af;">Or copy this link: <br><code style="word-break:break-all;">${link}</code></p>
    `, 'Reset your DoTrack password'),
  });
}

// NOTIF-01: Morning briefing
export async function sendMorningBriefing(to: string, name: string, todos: Array<{
  title: string; daily_todo?: string; expected_result?: string; commitment_statement?: string;
}>): Promise<void> {
  const todoCards = todos.map((t) => `
    <div class="card">
      <p class="card-title">${t.title}</p>
      ${t.daily_todo ? `<p class="card-body"><strong>Today:</strong> ${t.daily_todo}</p>` : ''}
      ${t.expected_result ? `<p class="card-body"><strong>Expected:</strong> ${t.expected_result}</p>` : ''}
      ${t.commitment_statement ? `<p class="card-body" style="font-style:italic;color:#4f46e5;">"${t.commitment_statement}"</p>` : ''}
    </div>
  `).join('');

  await send({
    to,
    subject: `☀️ Good morning, ${name}! Your plan for today`,
    html: baseTemplate(`
      <h2>Good morning, ${name}! ☀️</h2>
      <p>Here's your daily plan for <strong>${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</strong>:</p>
      ${todoCards || '<p style="color:#9ca3af;">No active todos. <a href="${env.WEB_URL}/todos">Create one</a>!</p>'}
      <p style="text-align:center;margin-top:24px;">
        <a href="${env.WEB_URL}" class="btn">Open DoTrack</a>
      </p>
    `, 'Your morning briefing'),
  });
}

// NOTIF-02: Evening check-in reminder
export async function sendEveningCheckIn(to: string, name: string, todos: Array<{
  id: string; title: string;
}>): Promise<void> {
  const todoLinks = todos.map((t) =>
    `<div class="card"><p class="card-title">${t.title}</p>
     <p><a href="${env.WEB_URL}/todos/${t.id}" class="btn btn-green" style="font-size:13px;padding:8px 18px;">Check in now</a></p></div>`
  ).join('');

  await send({
    to,
    subject: `🌙 Time to check in, ${name}!`,
    html: baseTemplate(`
      <h2>Evening check-in 🌙</h2>
      <p>Hi ${name}, it's time to log today's progress. How did your goals go today?</p>
      ${todoLinks}
      <p style="font-size:13px;color:#9ca3af;margin-top:16px;">
        ⏰ You have until <strong>6 AM tomorrow</strong> to submit — the grace period preserves your streak.
      </p>
    `, 'Evening check-in reminder'),
  });
}

// NOTIF-03: Overdue alert
export async function sendOverdueAlert(to: string, name: string, todo: {
  id: string; title: string; due_date: string;
}): Promise<void> {
  await send({
    to,
    subject: `⚠️ "${todo.title}" is overdue`,
    html: baseTemplate(`
      <h2>A todo is overdue ⚠️</h2>
      <p>Hi ${name}, your todo <strong>"${todo.title}"</strong> passed its due date of <strong>${todo.due_date}</strong> without reaching 100%.</p>
      <div class="card">
        <p class="card-title">${todo.title}</p>
        <p class="card-body">Due: ${todo.due_date}</p>
      </div>
      <p>You need to make a decision:</p>
      <p>
        <a href="${env.WEB_URL}/todos/${todo.id}" class="btn btn-amber" style="margin-right:12px;">Extend deadline</a>
        <a href="${env.WEB_URL}/todos/${todo.id}" class="btn" style="background:#6b7280;">Give up</a>
      </p>
      <p style="font-size:13px;color:#9ca3af;">Giving up is still a decision. You can start fresh anytime.</p>
    `, 'Todo overdue'),
  });
}

// NOTIF-05: Weekly review ready
export async function sendWeeklyReviewReady(to: string, name: string, stats: {
  total_points: number; completion_pct: number; best_day: string | null;
}): Promise<void> {
  await send({
    to,
    subject: `📋 Your week in review, ${name}`,
    html: baseTemplate(`
      <h2>Your weekly review is ready 📋</h2>
      <p>Hi ${name}, here's a snapshot of your week:</p>
      <div class="card" style="text-align:center;">
        <p style="font-size:32px;font-weight:800;color:#4f46e5;margin:0;">${stats.completion_pct}%</p>
        <p style="color:#9ca3af;font-size:13px;margin:4px 0 0;">Overall completion</p>
      </div>
      <div style="display:flex;gap:12px;margin-top:12px;">
        <div class="card" style="flex:1;text-align:center;">
          <p style="font-size:22px;font-weight:700;color:#8b5cf6;margin:0;">${stats.total_points}</p>
          <p style="color:#9ca3af;font-size:12px;margin:4px 0 0;">Points earned</p>
        </div>
        ${stats.best_day ? `<div class="card" style="flex:1;text-align:center;">
          <p style="font-size:18px;margin:0;">🏆</p>
          <p style="font-size:12px;color:#374151;margin:4px 0 0;font-weight:600;">Best day</p>
          <p style="color:#9ca3af;font-size:12px;margin:2px 0 0;">${stats.best_day}</p>
        </div>` : ''}
      </div>
      <p style="text-align:center;margin-top:24px;">
        <a href="${env.WEB_URL}/weekly-review" class="btn">View full review</a>
      </p>
    `, 'Weekly review'),
  });
}

// EXP-06: Export ready
export async function sendExportReady(to: string, name: string, exportType: 'pdf' | 'csv', downloadUrl: string): Promise<void> {
  await send({
    to,
    subject: `📄 Your DoTrack export is ready`,
    html: baseTemplate(`
      <h2>Your export is ready 📄</h2>
      <p>Hi ${name}, your <strong>${exportType.toUpperCase()}</strong> export has been generated and is ready to download.</p>
      <p style="text-align:center;">
        <a href="${downloadUrl}" class="btn">Download ${exportType.toUpperCase()}</a>
      </p>
      <p style="font-size:13px;color:#9ca3af;">This link will expire in 24 hours.</p>
    `, 'Your export is ready'),
  });
}

// ERR-02 / NOTIF-09: Push notification fallback email
export async function sendPushFallback(to: string, name: string, type: string, todoTitle?: string): Promise<void> {
  const messages: Record<string, { subject: string; body: string }> = {
    morning_briefing: { subject: `☀️ Good morning, ${name}!`, body: "Check your daily plan on DoTrack." },
    evening_checkin: { subject: `🌙 Check-in reminder, ${name}!`, body: "Don't forget to log today's progress." },
    overdue_alert: { subject: `⚠️ "${todoTitle}" is overdue`, body: "Go to DoTrack to extend or give up." },
  };
  const msg = messages[type] ?? { subject: 'DoTrack reminder', body: 'Open DoTrack to stay on track.' };

  await send({
    to,
    subject: msg.subject,
    html: baseTemplate(`
      <h2>${msg.subject}</h2>
      <p>Hi ${name}, ${msg.body}</p>
      <p style="text-align:center;">
        <a href="${env.WEB_URL}" class="btn">Open DoTrack</a>
      </p>
    `, msg.subject),
  });
}

// MON-08: Payment receipt
export async function sendPaymentReceipt(to: string, name: string, plan: string, amount: string, periodEnd: string): Promise<void> {
  await send({
    to,
    subject: `✅ Payment confirmed — DoTrack ${plan}`,
    html: baseTemplate(`
      <h2>Payment confirmed ✅</h2>
      <p>Hi ${name}, thank you for subscribing to DoTrack ${plan}!</p>
      <div class="card">
        <p class="card-title">Receipt</p>
        <p class="card-body">Plan: DoTrack ${plan}</p>
        <p class="card-body">Amount: ${amount}</p>
        <p class="card-body">Next renewal: ${periodEnd}</p>
      </div>
      <p style="font-size:13px;color:#9ca3af;">You can manage your subscription anytime from <a href="${env.WEB_URL}/settings">Settings → Billing</a>.</p>
      <p style="font-size:13px;color:#9ca3af;">As per our refund policy, you can request a full refund within 7 days of this charge.</p>
    `, 'Payment receipt'),
  });
}

export { send };
