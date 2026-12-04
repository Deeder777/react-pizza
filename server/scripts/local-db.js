// Runs a real PostgreSQL server for local development, without installing
// PostgreSQL on the machine. Data is kept in server/.pgdata between runs.
//
//   npm run db:local      (leave it running, stop with Ctrl+C)
//
// Connection string: postgres://postgres:postgres@localhost:5433/pizza

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const databaseDir = fileURLToPath(new URL('../.pgdata', import.meta.url));
const isFirstRun = !existsSync(`${databaseDir}/PG_VERSION`);

const postgres = new EmbeddedPostgres({
  databaseDir,
  user: 'postgres',
  password: 'postgres',
  port: 5433,
  persistent: true,
  onLog: () => {},
});

if (isFirstRun) await postgres.initialise();
await postgres.start();
if (isFirstRun) await postgres.createDatabase('pizza');

console.log('PostgreSQL is running: postgres://postgres:postgres@localhost:5433/pizza');
console.log('Press Ctrl+C to stop.');

process.on('SIGINT', async () => {
  await postgres.stop();
  process.exit(0);
});
