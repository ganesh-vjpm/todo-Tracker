import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('extension_logs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('todo_id').notNullable().references('id').inTable('todos').onDelete('CASCADE');
    t.date('original_due_date').notNullable();
    t.date('new_due_date').notNullable();
    t.timestamp('extended_at').notNullable().defaultTo(knex.fn.now());
    t.index(['todo_id']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('extension_logs');
}
