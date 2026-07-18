import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT) || 5432,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

pool.on('error', (err) => {
  // A background/idle client crashed. Log and let the process supervisor
  // decide whether to restart -- don't let this crash silently.
  console.error('Unexpected error on idle Postgres client', err);
});

/**
 * Run a series of queries inside a single transaction.
 * `fn` receives a connected client and must use it (not `pool`) for every
 * query so everything happens on the same session/transaction.
 */
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
