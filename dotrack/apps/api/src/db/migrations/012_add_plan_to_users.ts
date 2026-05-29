import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (t) => {
    t.enum('plan', ['free', 'pro', 'team']).notNullable().defaultTo('free');
    t.timestamp('last_active_at').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (t) => {
    t.dropColumn('plan');
    t.dropColumn('last_active_at');
  });
}
