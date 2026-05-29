import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('streak_records', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('todo_id').notNullable().unique().references('id').inTable('todos').onDelete('CASCADE');
    t.integer('current_streak').notNullable().defaultTo(0);
    t.integer('longest_streak').notNullable().defaultTo(0);
    t.date('last_checkin_date').nullable();
    t.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('streak_records');
}
