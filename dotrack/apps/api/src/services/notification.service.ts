import db from '../config/db';
import { sendPush } from './push.service';
import {
  sendMorningBriefing,
  sendEveningCheckIn,
  sendOverdueAlert,
  sendPushFallback,
  sendWeeklyReviewReady,
} from './email.service';

export async function registerToken(userId: string, body: { token: string; platform: 'ios' | 'android' | 'web' }) {
  await db('push_tokens')
    .insert({ user_id: userId, token: body.token, platform: body.platform })
    .onConflict(['user_id', 'token'])
    .merge();
}

export async function getAll(userId: string) {
  return db('notifications').where({ user_id: userId }).orderBy('scheduled_time', 'desc').limit(50);
}

export async function updateSettings(userId: string, settings: Record<string, unknown>) {
  const [user] = await db('users')
    .where({ id: userId })
    .update({
      preferences: db.raw(`preferences || ?::jsonb`, [JSON.stringify({ notifications: settings })]),
      updated_at: new Date(),
    })
    .returning('preferences');
  return user.preferences;
}

// ─── Main notification dispatch ───────────────────────────────────────────────
// Sends push notification first; if no push tokens or push fails 3 times → email fallback (NOTIF-09)

export async function scheduleForUser(
  userId: string,
  type: string,
  todoId?: string,
  extraData?: Record<string, unknown>
): Promise<void> {
  const user = await db('users').where({ id: userId }).first();
  if (!user) return;

  const prefs = user.preferences?.notifications ?? {};
  if (type === 'morning_briefing' && !prefs.morningEnabled) return;
  if (type === 'evening_checkin' && !prefs.eveningEnabled) return;
  if (type === 'overdue_alert' && !prefs.overdueEnabled) return;

  // SET-15: check focus hours — silence all notifications during focus window
  const focusHours = user.preferences?.focusHours;
  if (focusHours?.enabled) {
    const now = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: user.timezone }).format(new Date());
    if (isDuringFocusHours(now, focusHours.start, focusHours.end)) {
      console.log(`[Notification] Silenced during focus hours for user ${userId}`);
      return;
    }
  }

  const tokens = await db('push_tokens').where({ user_id: userId });
  let pushDelivered = false;

  // Try push first
  for (const t of tokens) {
    const channel = t.platform === 'web' ? 'push_web' : 'push_mobile';
    const [row] = await db('notifications').insert({
      user_id: userId,
      todo_id: todoId ?? null,
      type,
      channel,
      scheduled_time: new Date(),
      status: 'pending',
    }).returning('id');

    let retries = 0;
    while (retries < 3) {
      try {
        await sendPush(t.token, t.platform, type, todoId);
        await db('notifications').where({ id: row.id }).update({ status: 'delivered', delivered_at: new Date() });
        pushDelivered = true;
        break;
      } catch {
        retries++;
        if (retries >= 3) {
          await db('notifications').where({ id: row.id }).update({ status: 'failed' });
        }
      }
    }
  }

  // NOTIF-09: email fallback if push not delivered (no tokens or all failed)
  if (!pushDelivered && prefs.emailEnabled !== false && user.email) {
    try {
      const todo = todoId ? await db('todos').where({ id: todoId }).first() : null;
      await sendEmailFallback(user, type, todo, extraData);
    } catch (err) {
      console.error('[Email fallback] Failed:', err);
    }
  }
}

// ─── Typed email notification dispatchers ────────────────────────────────────

async function sendEmailFallback(
  user: { id: string; email: string; name: string; timezone: string },
  type: string,
  todo: { id: string; title: string; due_date?: string } | null,
  extraData?: Record<string, unknown>
): Promise<void> {
  switch (type) {
    case 'morning_briefing': {
      const activeTodos = await db('todos')
        .where({ user_id: user.id })
        .whereIn('status', ['active', 'in_progress'])
        .whereNull('deleted_at')
        .select('id', 'title', 'commitment_statement');

      const today = new Intl.DateTimeFormat('en-CA', { timeZone: user.timezone }).format(new Date()); // YYYY-MM-DD
      const dayPlans = await db('day_plans')
        .whereIn('todo_id', activeTodos.map((t: { id: string }) => t.id))
        .where('date', today)
        .select('todo_id', 'daily_todo', 'expected_result');

      const planMap: Record<string, { daily_todo: string; expected_result: string }> = {};
      dayPlans.forEach((p: { todo_id: string; daily_todo: string; expected_result: string }) => { planMap[p.todo_id] = p; });

      await sendMorningBriefing(user.email, user.name, activeTodos.map((t: { id: string; title: string; commitment_statement?: string }) => ({
        title: t.title,
        daily_todo: planMap[t.id]?.daily_todo,
        expected_result: planMap[t.id]?.expected_result,
        commitment_statement: t.commitment_statement,
      })));
      break;
    }

    case 'evening_checkin': {
      const activeTodos = await db('todos')
        .where({ user_id: user.id, status: 'in_progress' })
        .whereNull('deleted_at')
        .select('id', 'title');
      await sendEveningCheckIn(user.email, user.name, activeTodos);
      break;
    }

    case 'overdue_alert': {
      if (todo) {
        await sendOverdueAlert(user.email, user.name, {
          id: todo.id,
          title: todo.title,
          due_date: todo.due_date ?? '',
        });
      }
      break;
    }

    case 'weekly_review': {
      const stats = extraData as { total_points: number; completion_pct: number; best_day: string | null } | undefined;
      if (stats) await sendWeeklyReviewReady(user.email, user.name, stats);
      break;
    }

    default: {
      await sendPushFallback(user.email, user.name, type, todo?.title);
    }
  }
}

// ─── Standalone email senders (called directly from cron jobs) ────────────────

export async function sendMorningEmail(userId: string): Promise<void> {
  await scheduleForUser(userId, 'morning_briefing');
}

export async function sendEveningEmail(userId: string): Promise<void> {
  await scheduleForUser(userId, 'evening_checkin');
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isDuringFocusHours(currentHHMM: string, start: string, end: string): boolean {
  // Handles overnight ranges (e.g. 22:00–08:00)
  if (start <= end) return currentHHMM >= start && currentHHMM <= end;
  return currentHHMM >= start || currentHHMM <= end; // overnight
}
