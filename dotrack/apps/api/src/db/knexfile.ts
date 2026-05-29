import type { Knex } from 'knex';
import { config as dotenvConfig } from 'dotenv';
import path from 'path';

// Load .env from the api app root regardless of cwd
dotenvConfig({ path: path.resolve(__dirname, '../../.env') });

const config: Knex.Config = {
  client: 'pg',
  connection: process.env.DATABASE_URL,
  migrations: { directory: './migrations', extension: 'ts' },
  seeds: { directory: './seeds', extension: 'ts' },
};

export default config;
