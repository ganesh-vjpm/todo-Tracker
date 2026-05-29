import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('daily_checkins', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('todo_id').notNullable().references('id').inTable('todos').onDelete('CASCADE');
    t.date('date').notNullable();
    t.integer('actual_progress').notNullable().defaultTo(0).checkBetween([0, 100]);
    t.integer('progress_points').notNullable().defaultTo(0).checkBetween([0, 10]);
    t.enum('daily_status', ['great', 'good', 'nice', 'bad', 'worse']).notNullable().defaultTo('good');
    t.text('daily_note').nullable();
    t.enum('state', ['submitted', 'skipped', 'missed', 'pending']).notNullable().defaultTo('pending');
    t.timestamp('submitted_at').nullable();
    t.timestamps(true, true);
    t.unique(['todo_id', 'date']);
    t.index(['todo_id', 'state']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('daily_checkins');
}
