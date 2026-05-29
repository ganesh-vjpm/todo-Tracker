import db from '../config/db';
import { getTodayInTimezone } from '@dotrack/shared';

/**
 * CHECK-08: Lock check-ins for todos that missed the 6 AM grace period.
 * Marks yesterday's pending check-ins as 'missed' for users whose local time has passed 6 AM.
 */
export async function runGracePeriodLock(): Promise<void> {
  const users = await db('users').select('id', 'timezone');

  for (const user of users) {
    const now = new Date();
    const localHour = parseInt(
      new Intl.DateTimeFormat('en', { hour: 'numeric', hour12: false, timeZone: user.timezone }).format(now)
    );

    if (localHour < 6) continue; // Grace period still active

    const today = getTodayInTimezone(user.timezone);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const activeTodos = await db('todos')
      .where({ user_id: user.id })
      .whereIn('status', ['active', 'in_progress']);

    for (const todo of activeTodos) {
      const existing = await db('daily_checkins').where({ todo_id: todo.id, date: yesterdayStr }).first();
      if (!existing) {
        await db('daily_checkins').insert({
          todo_id: todo.id,
          date: yesterdayStr,
          actual_progress: 0,
          progress_points: 0,
          daily_status: 'bad',
          state: 'missed',
        }).onConflict(['todo_id', 'date']).ignore();
      }
    }
  }
}
