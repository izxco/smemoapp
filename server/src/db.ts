import pg from 'pg';
import { getEnv } from './env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: getEnv().DATABASE_URL,
  max: 15,
  idleTimeoutMillis: 30_000,
});

export async function pingDatabase(): Promise<boolean> {
  const result = await pool.query('SELECT 1 AS ok');
  return result.rowCount === 1;
}

export async function closeDatabase(): Promise<void> {
  await pool.end();
}
