import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';
import { pool } from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function migrate() {
  // schema.sql is written entirely with CREATE TABLE IF NOT EXISTS / CREATE
  // INDEX IF NOT EXISTS, so re-running it against an already-migrated
  // database is a safe no-op rather than an error.
  const sql = readFileSync(join(__dirname, '..', 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Migration complete (schema is up to date).');
}

migrate()
  .then(() => pool.end())
  .catch(async (err) => {
    console.error('Migration failed:', err.message);
    await pool.end();
    process.exitCode = 1;
  });
