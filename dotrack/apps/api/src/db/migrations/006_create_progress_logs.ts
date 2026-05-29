import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('progress_logs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('todo_id').notNullable().references('id').inTable('todos').onDelete('CASCADE');
    t.date('date').notNullable();
    t.integer('points_earned').notNullable().defaultTo(0);
    t.integer('max_points').notNullable().defaultTo(10);
    t.decimal('completion_pct', 5, 2).notNullable().defaultTo(0);
    t.decimal('subtodo_rollup_pct', 5, 2).notNullable().defaultTo(0);
    t.timestamps(true, true);
    t.unique(['todo_id', 'date']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('progress_logs');
}
