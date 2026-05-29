import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name', 100).notNullable();
    t.string('email', 255).notNullable().unique();
    t.string('password_hash').notNullable();
    t.string('avatar').nullable();
    t.string('timezone', 100).notNullable().defaultTo('UTC');
    t.jsonb('preferences').notNullable().defaultTo(JSON.stringify({
      defaultProgressView: 'percentage',
      weekStartDay: 'monday',
      theme: 'light',
      notifications: {
        morningEnabled: true,
        morningTime: '06:00',
        eveningEnabled: true,
        eveningTime: '21:00',
        overdueEnabled: true,
        emailEnabled: true,
        pushEnabled: true,
      },
    }));
    t.timestamp('delete_requested_at').nullable();
    t.timestamps(true, true);
  });

  await knex.schema.createTable('sessions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.text('token').notNullable();
    t.timestamp('expires_at').notNullable();
    t.timestamps(true, true);
    t.index(['user_id']);
  });

  await knex.schema.createTable('push_tokens', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.text('token').notNullable();
    t.enum('platform', ['ios', 'android', 'web']).notNullable();
    t.timestamps(true, true);
    t.unique(['user_id', 'token']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('push_tokens');
  await knex.schema.dropTableIfExists('sessions');
  await knex.schema.dropTableIfExists('users');
}
