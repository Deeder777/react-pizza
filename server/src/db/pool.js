import pg from 'pg';
import { config } from '../config.js';

// One connection pool for the whole process. Each query borrows a
// connection and returns it, so we never open a connection per request.
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  // Hosted PostgreSQL (Render, Railway) encrypts the connection but uses a
  // certificate Node cannot verify against its built-in CA list.
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
  // Serverless hosts (Vercel) start many small instances, so each one keeps
  // only a few connections; a long-running server (Render) can keep more.
  max: config.dbPoolMax,
});

// Runs `work` inside a transaction: every statement commits together,
// or none of them do if anything throws.
export async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
