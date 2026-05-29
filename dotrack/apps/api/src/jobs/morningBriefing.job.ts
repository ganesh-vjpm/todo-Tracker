import db from '../config/db';
import { scheduleForUser } from '../services/notification.service';

/**
 * NOTIF-01: Morning briefing per user timezone.
 * Runs every minute. Fires for users whose LOCAL time matches their morningTime preference.
 */
export async function runMorningBriefing(): Promise<void> {
  const users = await db('users')
    .whereRaw(`preferences->'notifications'->>'morningEnabled' = 'true'`);

  for (const user of users) {
    // Compute the user's current local HH:MM
    const localHHMM = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: user.timezone,
    }).format(new Date()).replace(',', '').trim(); // "06:00"

    const morningTime = user.preferences?.notifications?.morningTime;
    if (!morningTime || localHHMM !== morningTime) continue;

    const todos = await db('todos')
      .where({ user_id: user.id })
      .whereIn('status', ['active', 'in_progress'])
      .whereNull('deleted_at');

    for (const todo of todos) {
      await scheduleForUser(user.id, 'morning_briefing', todo.id);
    }
  }
}
