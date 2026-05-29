import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // FOCUS-05: focus sessions
  await knex.schema.createTable('focus_sessions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('sub_todo_id').nullable().references('id').inTable('sub_todos').onDelete('SET NULL');
    t.uuid('todo_id').nullable().references('id').inTable('todos').onDelete('SET NULL');
    t.timestamp('started_at').notNullable().defaultTo(knex.fn.now());
    t.timestamp('ended_at').nullable();
    t.integer('duration_minutes').nullable();      // actual duration
    t.integer('work_minutes').notNullable().defaultTo(25);  // configured work period
    t.integer('break_minutes').notNullable().defaultTo(5);  // configured break period
    t.integer('points_earned').nullable();
    t.enum('status', ['running', 'paused', 'completed', 'canceled']).notNullable().defaultTo('running');
    t.timestamps(true, true);
  });

  // WR-06: weekly reviews
  await knex.schema.createTable('weekly_reviews', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('week_start_date', 10).notNullable(); // YYYY-MM-DD (Monday)
    t.jsonb('summary_json').notNullable().defaultTo('{}');
    t.timestamps(true, true);
    t.unique(['user_id', 'week_start_date']);
  });

  // SET-15: focus hours on users preferences (stored in JSONB — no column needed)
  // We use existing preferences JSONB: { focusHours: { enabled, start, end } }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('weekly_reviews');
  await knex.schema.dropTableIfExists('focus_sessions');
}
