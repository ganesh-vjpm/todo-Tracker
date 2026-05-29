import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('subscriptions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().unique().references('id').inTable('users').onDelete('CASCADE');
    t.enum('plan', ['free', 'pro', 'team']).notNullable().defaultTo('free');
    t.enum('status', ['active', 'trialing', 'past_due', 'canceled', 'expired']).notNullable().defaultTo('active');
    t.string('stripe_customer_id', 255).nullable();
    t.string('stripe_subscription_id', 255).nullable();
    t.string('stripe_price_id', 255).nullable();
    t.boolean('trial_used').notNullable().defaultTo(false);
    t.timestamp('trial_ends_at').nullable();
    t.timestamp('current_period_start').nullable();
    t.timestamp('current_period_end').nullable();
    t.timestamp('canceled_at').nullable();
    t.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('subscriptions');
}
