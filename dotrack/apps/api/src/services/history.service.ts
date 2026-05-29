import db from '../config/db';
import { getUserPlan, PLAN_LIMITS } from './subscription.service';

export async function getAll(userId: string, filters: Record<string, string>) {
  const plan = await getUserPlan(userId);
  const historyDays = PLAN_LIMITS[plan].history_days;

  let query = db('daily_checkins')
    .join('todos', 'todos.id', 'daily_checkins.todo_id')
    .where('todos.user_id', userId)
    .select('daily_checkins.*', 'todos.title as todo_title', 'todos.goal_type', 'todos.id as todo_id');

  // HIST-11: gate to 7 days for free users
  if (historyDays !== Infinity) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - historyDays);
    query = query.where('daily_checkins.date', '>=', cutoff.toISOString().split('T')[0]);
  }

  if (filters.from) query = query.where('daily_checkins.date', '>=', filters.from);
  if (filters.to) query = query.where('daily_checkins.date', '<=', filters.to);
  if (filters.mood) query = query.where('daily_checkins.daily_status', filters.mood);
  if (filters.search) {
    query = query.where((b) => b
      .whereILike('todos.title', `%${filters.search}%`)
      .orWhereILike('daily_checkins.daily_note', `%${filters.search}%`)
    );
  }

  query = query.orderBy('daily_checkins.date', 'desc');

  // HIST-12: paginate 30/page
  const page = Math.max(1, parseInt(filters.page ?? '1', 10));
  const limit = 30;
  const offset = (page - 1) * limit;

  const items = await query.limit(limit).offset(offset);

  // Count for pagination meta
  let countQuery = db('daily_checkins')
    .join('todos', 'todos.id', 'daily_checkins.todo_id')
    .where('todos.user_id', userId);
  if (historyDays !== Infinity) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - historyDays);
    countQuery = countQuery.where('daily_checkins.date', '>=', cutoff.toISOString().split('T')[0]);
  }
  const [{ count }] = await countQuery.count('daily_checkins.id as count');

  return {
    items,
    total: Number(count),
    page,
    limit,
    pages: Math.ceil(Number(count) / limit),
    plan_restricted: historyDays !== Infinity ? false : false,
    history_days: historyDays,
  };
}

export async function getByTodoId(todoId: string, userId: string, filters: Record<string, string>) {
  await db('todos').where({ id: todoId, user_id: userId }).first().then(t => {
    if (!t) throw Object.assign(new Error('Todo not found'), { status: 404 });
  });

  const plan = await getUserPlan(userId);
  const historyDays = PLAN_LIMITS[plan].history_days;

  let query = db('daily_checkins').where({ todo_id: todoId });

  if (historyDays !== Infinity) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - historyDays);
    query = query.where('date', '>=', cutoff.toISOString().split('T')[0]);
  }

  if (filters.from) query = query.where('date', '>=', filters.from);
  if (filters.to) query = query.where('date', '<=', filters.to);

  return query.orderBy('date', 'asc');
}
