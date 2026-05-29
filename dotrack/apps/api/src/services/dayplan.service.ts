import db from '../config/db';
import type { CreateDayPlanDto, UpdateDayPlanDto } from '@dotrack/shared';

export async function getByTodoId(todoId: string, userId: string) {
  // Verify ownership
  await db('todos').where({ id: todoId, user_id: userId }).first().then(t => {
    if (!t) throw Object.assign(new Error('Todo not found'), { status: 404 });
  });
  return db('day_plans').where({ todo_id: todoId }).orderBy('day_number', 'asc');
}

export async function create(body: CreateDayPlanDto, userId: string) {
  await db('todos').where({ id: body.todo_id, user_id: userId }).first().then(t => {
    if (!t) throw Object.assign(new Error('Todo not found'), { status: 404 });
  });
  const [plan] = await db('day_plans').insert(body).returning('*');
  return plan;
}

export async function update(id: string, body: UpdateDayPlanDto, userId: string) {
  const plan = await db('day_plans').where({ id }).first();
  if (!plan) throw Object.assign(new Error('Day plan not found'), { status: 404 });
  await db('todos').where({ id: plan.todo_id, user_id: userId }).first().then(t => {
    if (!t) throw Object.assign(new Error('Forbidden'), { status: 403 });
  });
  const [updated] = await db('day_plans').where({ id }).update({ ...body, updated_at: new Date() }).returning('*');
  return updated;
}

export async function remove(id: string, userId: string): Promise<void> {
  const plan = await db('day_plans').where({ id }).first();
  if (!plan) throw Object.assign(new Error('Day plan not found'), { status: 404 });
  await db('todos').where({ id: plan.todo_id, user_id: userId }).first().then(t => {
    if (!t) throw Object.assign(new Error('Forbidden'), { status: 403 });
  });
  await db('day_plans').where({ id }).delete();
}
