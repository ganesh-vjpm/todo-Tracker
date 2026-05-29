import db from '../config/db';
import type { CreateCheckInDto } from '@dotrack/shared';
import { getTodayInTimezone } from '@dotrack/shared';
import { CHECKIN_GRACE_PERIOD_HOUR } from '@dotrack/shared';
import { updateStreak } from './streak.service';
import { recalculate } from './progress.service';
import { broadcastToUser } from '../config/websocket';
import { getLocalHour } from '../utils/timezone';

export async function getByTodoId(todoId: string, userId: string) {
  await assertOwnership(todoId, userId);
  return db('daily_checkins').where({ todo_id: todoId }).orderBy('date', 'asc');
}

export async function submit(body: CreateCheckInDto, userId: string) {
  const todo = await db('todos').where({ id: body.todo_id, user_id: userId }).first();
  if (!todo) throw Object.assign(new Error('Todo not found'), { status: 404 });

  const user = await db('users').where({ id: userId }).first();

  // CHECK-08: lock check-in after grace period using user's LOCAL timezone hour
  const today = getTodayInTimezone(user.timezone);
  const checkInDate = body.date;
  const localHour = getLocalHour(user.timezone);

  const isPreviousDay = checkInDate < today;
  if (isPreviousDay && localHour >= CHECKIN_GRACE_PERIOD_HOUR) {
    throw Object.assign(
      new Error('Check-in window has closed for this date (grace period ended)'),
      { status: 400 }
    );
  }

  // Upsert check-in
  const existing = await db('daily_checkins').where({ todo_id: body.todo_id, date: body.date }).first();
  let checkIn;
  if (existing) {
    [checkIn] = await db('daily_checkins')
      .where({ id: existing.id })
      .update({
        actual_progress: body.actual_progress,
        progress_points: body.progress_points,
        daily_status: body.daily_status,
        daily_note: body.daily_note,
        state: 'submitted',
        submitted_at: new Date(),
      })
      .returning('*');
  } else {
    [checkIn] = await db('daily_checkins')
      .insert({
        todo_id: body.todo_id,
        date: body.date,
        actual_progress: body.actual_progress,
        progress_points: body.progress_points,
        daily_status: body.daily_status,
        daily_note: body.daily_note,
        state: 'submitted',
        submitted_at: new Date(),
      })
      .returning('*');
  }

  // Update streak
  await updateStreak(body.todo_id, body.date);

  // Recalculate progress log
  await recalculate(body.todo_id, body.date);

  // Real-time push via WebSocket
  broadcastToUser(userId, { type: 'checkin_submitted', payload: checkIn });

  return checkIn;
}

export async function skip(todoId: string, userId: string) {
  await assertOwnership(todoId, userId);

  const user = await db('users').where({ id: userId }).first();
  const today = getTodayInTimezone(user.timezone);

  const existing = await db('daily_checkins').where({ todo_id: todoId, date: today }).first();
  if (existing) {
    const [updated] = await db('daily_checkins')
      .where({ id: existing.id })
      .update({ state: 'skipped' })
      .returning('*');
    return updated;
  }

  const [checkIn] = await db('daily_checkins')
    .insert({
      todo_id: todoId,
      date: today,
      actual_progress: 0,
      progress_points: 0,
      daily_status: 'bad',
      state: 'skipped',
    })
    .returning('*');

  return checkIn;
}

async function assertOwnership(todoId: string, userId: string) {
  const todo = await db('todos').where({ id: todoId, user_id: userId }).first();
  if (!todo) throw Object.assign(new Error('Todo not found'), { status: 404 });
}
