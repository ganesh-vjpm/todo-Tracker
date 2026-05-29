import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // AUTH-15: 2FA columns on users
  await knex.schema.alterTable('users', (t) => {
    t.boolean('two_fa_enabled').notNullable().defaultTo(false);
    t.string('two_fa_secret', 255).nullable();          // TOTP secret (encrypted at rest ideally)
    t.string('avatar_url', 1000).nullable();             // AUTH-08: S3 URL
    t.integer('failed_login_attempts').notNullable().defaultTo(0); // SEC-02
    t.timestamp('locked_until').nullable();              // lockout expiry
    // last_active_at added in migration 012 — skip
  });

  // AUTH-04: backup/recovery codes
  await knex.schema.createTable('recovery_codes', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('code_hash', 255).notNullable();   // bcrypt hash of the 8-char code
    t.boolean('used').notNullable().defaultTo(false);
    t.timestamp('used_at').nullable();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    t.index(['user_id']);
  });

  // AUTH-16: add device_info + last_active_at to sessions
  await knex.schema.alterTable('sessions', (t) => {
    t.string('device_info', 500).nullable();
    t.timestamp('last_active_at').notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('recovery_codes');
  await knex.schema.alterTable('users', (t) => {
    t.dropColumn('two_fa_enabled');
    t.dropColumn('two_fa_secret');
    t.dropColumn('avatar_url');
    t.dropColumn('failed_login_attempts');
    t.dropColumn('locked_until');
  });
  await knex.schema.alterTable('sessions', (t) => {
    t.dropColumn('device_info');
    t.dropColumn('last_active_at');
  });
}
