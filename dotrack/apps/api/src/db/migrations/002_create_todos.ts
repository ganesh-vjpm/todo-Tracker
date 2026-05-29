import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('todos', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.enum('goal_type', ['habit', 'task', 'project']).notNullable();
    t.string('title', 255).notNullable();
    t.text('description').nullable();
    t.date('due_date').notNullable();
    t.enum('priority', ['high', 'medium', 'low']).notNullable().defaultTo('medium');
    t.enum('status', ['draft', 'active', 'in_progress', 'completed', 'overdue', 'extended', 'abandoned'])
      .notNullable()
      .defaultTo('draft');
    t.string('category', 100).nullable();
    t.timestamp('deleted_at').nullable();
    t.timestamps(true, true);
    t.index(['user_id', 'status']);
    t.index(['user_id', 'goal_type']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('todos');
}
