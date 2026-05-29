import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('day_plans', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('todo_id').notNullable().references('id').inTable('todos').onDelete('CASCADE');
    t.integer('day_number').notNullable();
    t.date('date').notNullable();
    t.string('daily_todo', 255).notNullable();
    t.text('description').nullable();
    t.text('expected_result').notNullable();
    t.timestamps(true, true);
    t.index(['todo_id']);
    t.unique(['todo_id', 'day_number']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('day_plans');
}
