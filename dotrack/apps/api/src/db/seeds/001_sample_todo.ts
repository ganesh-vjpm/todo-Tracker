import type { Knex } from 'knex';

// ONB-02: Insert a sample todo for dev user (email: demo@dotrack.app)
export async function seed(knex: Knex): Promise<void> {
  const user = await knex('users').where({ email: 'demo@dotrack.app' }).first();
  if (!user) return;

  // Remove old seed data
  await knex('todos').where({ user_id: user.id, title: 'Read 10 pages every day' }).delete();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 30);
  const dueDate = tomorrow.toISOString().split('T')[0];

  const [todo] = await knex('todos')
    .insert({
      user_id: user.id,
      goal_type: 'habit',
      title: 'Read 10 pages every day',
      description: 'Build a daily reading habit — 10 pages per day, any book.',
      due_date: dueDate,
      priority: 'medium',
      status: 'active',
      category: 'Self-Improvement',
    })
    .returning('*');

  // Seed two day plans
  await knex('day_plans').insert([
    {
      todo_id: todo.id,
      day_number: 1,
      date: new Date().toISOString().split('T')[0],
      daily_todo: 'Read pages 1–10',
      description: 'Start with the introduction and first chapter.',
      expected_result: 'Understand the core premise of the book.',
    },
    {
      todo_id: todo.id,
      day_number: 2,
      date: (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().split('T')[0]; })(),
      daily_todo: 'Read pages 11–20',
      description: 'Continue with chapter two.',
      expected_result: 'Note three key ideas from pages 11–20.',
    },
  ]);

  // Seed a streak record
  await knex('streak_records').insert({
    todo_id: todo.id,
    current_streak: 0,
    longest_streak: 0,
  }).onConflict('todo_id').ignore();
}
