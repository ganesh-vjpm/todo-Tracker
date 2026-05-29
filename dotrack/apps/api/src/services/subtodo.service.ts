import db from '../config/db';
import type { CreateSubTodoDto, UpdateSubTodoDto } from '@dotrack/shared';

async function assertOwnership(todoId: string, userId: string) {
  const todo = await db('todos').where({ id: todoId, user_id: userId }).first();
  if (!todo) throw Object.assign(new Error('Todo not found'), { status: 404 });
}

export async function getByTodoId(todoId: string, userId: string) {
  await assertOwnership(todoId, userId);
  return db('sub_todos').where({ todo_id: todoId }).orderBy('order', 'asc');
}

export async function create(body: CreateSubTodoDto, userId: string) {
  await assertOwnership(body.todo_id, userId);
  const maxOrder = await db('sub_todos').where({ todo_id: body.todo_id }).max('order as m').first();
  const order = Number(maxOrder?.m ?? 0) + 1;
  const [item] = await db('sub_todos').insert({ ...body, order, status: 'not_started', progress: 0 }).returning('*');
  return item;
}

export async function update(id: string, body: UpdateSubTodoDto, userId: string) {
  const item = await db('sub_todos').where({ id }).first();
  if (!item) throw Object.assign(new Error('Sub-todo not found'), { status: 404 });
  await assertOwnership(item.todo_id, userId);
  const [updated] = await db('sub_todos').where({ id }).update({ ...body, updated_at: new Date() }).returning('*');
  return updated;
}

export async function remove(id: string, userId: string): Promise<void> {
  const item = await db('sub_todos').where({ id }).first();
  if (!item) throw Object.assign(new Error('Sub-todo not found'), { status: 404 });
  await assertOwnership(item.todo_id, userId);
  await db('sub_todos').where({ id }).delete();
}

export async function reorder(todoId: string, order: string[], userId: string): Promise<void> {
  await assertOwnership(todoId, userId);
  await Promise.all(order.map((subId, idx) => db('sub_todos').where({ id: subId, todo_id: todoId }).update({ order: idx + 1 })));
}
