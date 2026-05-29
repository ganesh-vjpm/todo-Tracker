import db from '../config/db';
import { getTodayInTimezone } from '@dotrack/shared';
import { scheduleForUser } from '../services/notification.service';

/**
 * OVER-01: Scan for todos that have passed their due_date without reaching 100% completion.
 * Runs once daily at midnight UTC.
 */
export async function runOverdueDetection(): Promise<void> {
  const users = await db('users').select('id', 'timezone');

  for (const user of users) {
    const today = getTodayInTimezone(user.timezone);
    const overdueTodos = await db('todos')
      .where({ user_id: user.id })
      .whereIn('status', ['active', 'in_progress'])
      .where('due_date', '<', today);

    for (const todo of overdueTodos) {
      await db('todos').where({ id: todo.id }).update({ status: 'overdue' });
      await scheduleForUser(user.id, 'overdue_alert', todo.id);
    }
  }
}
