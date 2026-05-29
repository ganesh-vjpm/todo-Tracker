import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('notifications', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('todo_id').nullable().references('id').inTable('todos').onDelete('SET NULL');
    t.enum('type', ['morning_briefing', 'evening_checkin', 'overdue_alert']).notNullable();
    t.enum('channel', ['push_mobile', 'push_web', 'email']).notNullable();
    t.timestamp('scheduled_time').notNullable();
    t.timestamp('delivered_at').nullable();
    t.enum('status', ['pending', 'delivered', 'failed']).notNullable().defaultTo('pending');
    t.timestamps(true, true);
    t.index(['user_id', 'status']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('notifications');
}
