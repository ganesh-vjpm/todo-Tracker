import db from '../config/db';
import { scheduleForUser } from '../services/notification.service';

/**
 * NOTIF-02: Evening check-in reminder per user timezone.
 * Runs every minute. Fires for users whose LOCAL time matches their eveningTime preference.
 */
export async function runEveningCheckIn(): Promise<void> {
  const users = await db('users')
    .whereRaw(`preferences->'notifications'->>'eveningEnabled' = 'true'`);

  for (const user of users) {
    // Compute the user's current local HH:MM
    const localHHMM = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: user.timezone,
    }).format(new Date()).replace(',', '').trim(); // "21:00"

    const eveningTime = user.preferences?.notifications?.eveningTime;
    if (!eveningTime || localHHMM !== eveningTime) continue;

    const todos = await db('todos')
      .where({ user_id: user.id, status: 'in_progress' })
      .whereNull('deleted_at');

    for (const todo of todos) {
      await scheduleForUser(user.id, 'evening_checkin', todo.id);
    }
  }
}
