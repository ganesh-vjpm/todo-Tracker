import { env } from '../config/env';

// Lazy-initialise firebase-admin only when credentials are present
let firebaseApp: import('firebase-admin/app').App | null = null;

function getFirebaseApp() {
  if (firebaseApp) return firebaseApp;
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_PRIVATE_KEY || !env.FIREBASE_CLIENT_EMAIL) return null;

  const { initializeApp, cert } = require('firebase-admin/app');
  firebaseApp = initializeApp({
    credential: cert({
      projectId: env.FIREBASE_PROJECT_ID,
      privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
    }),
  });
  return firebaseApp;
}

async function sendFirebasePush(token: string, title: string, body: string, data?: Record<string, string>): Promise<void> {
  const app = getFirebaseApp();
  if (!app) {
    console.log(`[Push] Firebase not configured — skipped: ${title}`);
    return;
  }
  const { getMessaging } = require('firebase-admin/messaging');
  await getMessaging(app).send({ token, notification: { title, body }, data });
}

async function sendWebPush(subscription: string, title: string, body: string): Promise<void> {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT) {
    console.log(`[WebPush] VAPID not configured — skipped: ${title}`);
    return;
  }
  const webpush = require('web-push');
  webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  await webpush.sendNotification(
    JSON.parse(subscription),
    JSON.stringify({ title, body })
  );
}

export async function sendPush(
  token: string,
  platform: 'ios' | 'android' | 'web',
  type: string,
  _todoId?: string
): Promise<void> {
  const title = getTitleForType(type);
  const body = getBodyForType(type);

  if (platform === 'android' || platform === 'ios') {
    await sendFirebasePush(token, title, body, { type });
  } else if (platform === 'web') {
    await sendWebPush(token, title, body);
  }
}

function getTitleForType(type: string): string {
  const titles: Record<string, string> = {
    morning_briefing: 'Good morning! Your plan is ready.',
    evening_checkin: "Time to check in! How'd today go?",
    overdue_alert: 'A task is overdue — Extend or Give Up?',
  };
  return titles[type] ?? 'DoTrack';
}

function getBodyForType(type: string): string {
  const bodies: Record<string, string> = {
    morning_briefing: "Tap to see today's expected results.",
    evening_checkin: 'Log your progress and mood for the day.',
    overdue_alert: 'Make a decision to keep your list clean.',
  };
  return bodies[type] ?? '';
}
