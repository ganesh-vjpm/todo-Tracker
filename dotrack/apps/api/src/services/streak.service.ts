import db from '../config/db';
import { isStreakBroken } from '@dotrack/shared';

export async function updateStreak(todoId: string, checkInDate: string): Promise<void> {
  let record = await db('streak_records').where({ todo_id: todoId }).first();

  if (!record) {
    await db('streak_records').insert({
      todo_id: todoId,
      current_streak: 1,
      longest_streak: 1,
      last_checkin_date: checkInDate,
    });
    return;
  }

  const broken = isStreakBroken(record.last_checkin_date, checkInDate);
  const newStreak = broken ? 1 : record.current_streak + 1;
  const longestStreak = Math.max(record.longest_streak, newStreak);

  await db('streak_records').where({ todo_id: todoId }).update({
    current_streak: newStreak,
    longest_streak: longestStreak,
    last_checkin_date: checkInDate,
  });
}

export async function resetStreak(todoId: string): Promise<void> {
  await db('streak_records').where({ todo_id: todoId }).update({ current_streak: 0 });
}

export async function getStreak(todoId: string) {
  return db('streak_records').where({ todo_id: todoId }).first();
}
