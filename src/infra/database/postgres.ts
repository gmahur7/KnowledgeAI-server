import { Pool } from 'pg';
import { env } from '../../config/env.js';

export const pgPool = new Pool({
  connectionString: env.DATABASE_URL,
});

export async function checkPostgresConnection(): Promise<boolean> {
  try {
    await pgPool.query('SELECT 1');
    return true;
  } catch (error) {
    console.error('Postgres connection check failed:', error);
    return false;
  }
}
