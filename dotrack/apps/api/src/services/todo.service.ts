import db from '../config/db';
import type { CreateTodoDto, UpdateTodoDto, OverdueAction } from '@dotrack/shared';
import { GUEST_TODO_LIMIT, TODO_STATUS_TRANSITIONS } from '@dotrack/shared';
import { assertCanCreateTodo } from './subscription.service';

export async function getAll(userId: string, filters: Record<string, string>) {
  let query = db('todos').where({ user_id: userId }).whereNull('deleted_at');
  if (filters.status) query = query.where({ status: filters.status });
  if (filters.goal_type) query = query.where({ goal_type: filters.goal_type });
  if (filters.priority) query = query.where({ priority: filters.priority });

  // TODO-07: search
  if (filters.search) {
    query = query.where((b) => b
      .whereILike('title', `%${filters.search}%`)
      .orWhereILike('category', `%${filters.search}%`)
      .orWhereILike('description', `%${filters.search}%`)
    );
  }

  // SRCH-06: sort
  const sortCol = filters.sort ?? 'created_at';
  const sortDir = filters.dir === 'asc' ? 'asc' : 'desc';
  query = query.orderBy(sortCol, sortDir);

  // TODO-13: pagination (20 per page)
  const page = Math.max(1, parseInt(filters.page ?? '1', 10));
  const limit = Math.min(100, parseInt(filters.limit ?? '20', 10));
  const offset = (page - 1) * limit;

  const todos = await query.limit(limit).offset(offset);
  const [{ count }] = await db('todos').where({ user_id: userId }).whereNull('deleted_at').count('id as count');

  // Attach tags to each todo
  if (todos.length > 0) {
    const todoIds = todos.map((t: { id: string }) => t.id);
    const tagRows = await db('todo_tags')
      .join('tags', 'tags.id', 'todo_tags.tag_id')
      .whereIn('todo_tags.todo_id', todoIds)
      .select('todo_tags.todo_id', 'tags.id', 'tags.name', 'tags.colour');

    const tagsByTodo: Record<string, { id: string; name: string; colour: string }[]> = {};
    for (const row of tagRows) {
      if (!tagsByTodo[row.todo_id]) tagsByTodo[row.todo_id] = [];
      tagsByTodo[row.todo_id].push({ id: row.id, name: row.name, colour: row.colour });
    }
    todos.forEach((t: Record<string, unknown>) => { t.tags = tagsByTodo[t.id as string] ?? []; });
  }

  return { todos, total: Number(count), page, limit, pages: Math.ceil(Number(count) / limit) };
}

export async function getById(id: string, userId: string) {
  const todo = await db('todos').where({ id, user_id: userId }).whereNull('deleted_at').first();
  if (!todo) throw Object.assign(new Error('Todo not found'), { status: 404 });

  const tags = await db('todo_tags')
    .join('tags', 'tags.id', 'todo_tags.tag_id')
    .where('todo_tags.todo_id', id)
    .select('tags.id', 'tags.name', 'tags.colour');
  return { ...todo, tags };
}

export async function create(userId: string, body: CreateTodoDto & { commitment_statement?: string; tag_ids?: string[] }, isGuest: boolean) {
  if (isGuest) {
    const count = await db('todos').where({ user_id: userId }).count('id as c').first();
    if (Number(count?.c ?? 0) >= GUEST_TODO_LIMIT) {
      throw Object.assign(new Error('Guest limit reached. Sign up for unlimited todos.'), { status: 403 });
    }
  } else {
    await assertCanCreateTodo(userId);
  }

  const { tag_ids, ...todoBody } = body;
  const [todo] = await db('todos').insert({ ...todoBody, user_id: userId, status: 'draft' }).returning('*');

  // Attach tags (TODO-10)
  if (tag_ids?.length) {
    await db('todo_tags').insert(tag_ids.map((tag_id) => ({ todo_id: todo.id, tag_id })));
  }

  return getById(todo.id, userId);
}

export async function update(id: string, userId: string, body: UpdateTodoDto & { commitment_statement?: string; tag_ids?: string[] }) {
  const todo = await db('todos').where({ id, user_id: userId }).whereNull('deleted_at').first();
  if (!todo) throw Object.assign(new Error('Todo not found'), { status: 404 });

  if (body.status && body.status !== todo.status) {
    const allowed = TODO_STATUS_TRANSITIONS[todo.status as keyof typeof TODO_STATUS_TRANSITIONS] ?? [];
    if (!allowed.includes(body.status)) {
      throw Object.assign(
        new Error(`Cannot transition from '${todo.status}' to '${body.status}'`),
        { status: 400 }
      );
    }
  }

  const { tag_ids, ...updateBody } = body;
  await db('todos').where({ id }).update({ ...updateBody, updated_at: new Date() });

  // Update tags if provided (TODO-10)
  if (tag_ids !== undefined) {
    await db('todo_tags').where({ todo_id: id }).delete();
    if (tag_ids.length) {
      await db('todo_tags').insert(tag_ids.map((tag_id) => ({ todo_id: id, tag_id })));
    }
  }

  return getById(id, userId);
}

export async function remove(id: string, userId: string): Promise<void> {
  const todo = await db('todos').where({ id, user_id: userId }).whereNull('deleted_at').first();
  if (!todo) throw Object.assign(new Error('Todo not found'), { status: 404 });
  await db('todos').where({ id }).update({ deleted_at: new Date() });
}

export async function handleOverdue(id: string, userId: string, action: OverdueAction) {
  const todo = await db('todos').where({ id, user_id: userId }).whereNull('deleted_at').first();
  if (!todo) throw Object.assign(new Error('Todo not found'), { status: 404 });
  if (todo.status !== 'overdue') throw Object.assign(new Error('Todo is not overdue'), { status: 400 });

  if (action.action === 'extend') {
    if (!action.new_due_date) throw Object.assign(new Error('new_due_date required'), { status: 400 });
    await db('extension_logs').insert({ todo_id: id, original_due_date: todo.due_date, new_due_date: action.new_due_date });
    const [updated] = await db('todos').where({ id }).update({ status: 'extended', due_date: action.new_due_date }).returning('*');
    return updated;
  }

  const [updated] = await db('todos').where({ id }).update({ status: 'abandoned' }).returning('*');
  return updated;
}

// ─── Templates (TODO-11) ───────────────────────────────────────────────────────

export async function getTemplates(userId: string) {
  return db('templates').where({ user_id: userId }).orderBy('created_at', 'desc');
}

export async function createTemplate(userId: string, body: { name: string; goal_type: string; description?: string; priority?: string; category?: string; commitment_statement?: string; day_plans_json?: unknown[]; sub_todos_json?: unknown[] }) {
  const existing = await db('templates').where({ user_id: userId }).count('id as c').first();
  if (Number(existing?.c ?? 0) >= 20) throw Object.assign(new Error('Template limit reached (20)'), { status: 400 });
  const [t] = await db('templates').insert({ user_id: userId, ...body, day_plans_json: JSON.stringify(body.day_plans_json ?? []), sub_todos_json: JSON.stringify(body.sub_todos_json ?? []) }).returning('*');
  return t;
}

export async function deleteTemplate(userId: string, templateId: string): Promise<void> {
  const t = await db('templates').where({ id: templateId, user_id: userId }).first();
  if (!t) throw Object.assign(new Error('Template not found'), { status: 404 });
  await db('templates').where({ id: templateId }).delete();
}

export async function createFromTemplate(userId: string, templateId: string, overrides: { due_date: string; title?: string }) {
  const template = await db('templates').where({ id: templateId, user_id: userId }).first();
  if (!template) throw Object.assign(new Error('Template not found'), { status: 404 });

  await assertCanCreateTodo(userId);

  const [todo] = await db('todos').insert({
    user_id: userId,
    goal_type: template.goal_type,
    title: overrides.title ?? template.name,
    description: template.description,
    due_date: overrides.due_date,
    priority: template.priority,
    category: template.category,
    commitment_statement: template.commitment_statement,
    status: 'draft',
  }).returning('*');

  // Create day plans from template
  const dayPlans: Array<Record<string, unknown>> = Array.isArray(template.day_plans_json)
    ? template.day_plans_json
    : JSON.parse(template.day_plans_json ?? '[]');

  if (dayPlans.length) {
    const startDate = new Date(overrides.due_date);
    startDate.setDate(startDate.getDate() - dayPlans.length + 1);
    for (let i = 0; i < dayPlans.length; i++) {
      const d = new Date(startDate); d.setDate(d.getDate() + i);
      await db('day_plans').insert({ todo_id: todo.id, ...dayPlans[i], date: d.toISOString().split('T')[0] });
    }
  }

  return getById(todo.id, userId);
}
