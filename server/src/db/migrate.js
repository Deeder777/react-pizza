import { readFile } from 'node:fs/promises';
import { pool } from './pool.js';

// Creates all tables by running schema.sql. Safe to run on every deploy.
export async function migrate() {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(sql);
}

// Run directly: `npm run db:migrate`
if (import.meta.main) {
  await migrate();
  console.log('Database schema is up to date.');
  await pool.end();
}
