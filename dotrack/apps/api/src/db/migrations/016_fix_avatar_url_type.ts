import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // avatar_url was varchar(1000) — too short for base64 data URLs (dev fallback)
  await knex.raw('ALTER TABLE users ALTER COLUMN avatar_url TYPE TEXT');
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('ALTER TABLE users ALTER COLUMN avatar_url TYPE VARCHAR(1000) USING SUBSTRING(avatar_url, 1, 1000)');
}
