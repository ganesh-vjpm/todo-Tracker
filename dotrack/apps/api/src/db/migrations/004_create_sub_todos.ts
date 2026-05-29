import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('sub_todos', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('todo_id').notNullable().references('id').inTable('todos').onDelete('CASCADE');
    t.uuid('day_plan_id').nullable().references('id').inTable('day_plans').onDelete('SET NULL');
    t.string('name', 255).notNullable();
    t.text('description').nullable();
    t.enum('priority', ['high', 'medium', 'low']).notNullable().defaultTo('medium');
    t.enum('status', ['not_started', 'in_progress', 'done']).notNullable().defaultTo('not_started');
    t.integer('progress').notNullable().defaultTo(0).checkBetween([0, 100]);
    t.boolean('is_repeating').notNullable().defaultTo(false);
    t.integer('order').notNullable().defaultTo(0);
    t.timestamps(true, true);
    t.index(['todo_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('sub_todos');
}
