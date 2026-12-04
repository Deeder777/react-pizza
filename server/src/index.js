import { app } from './app.js';
import { config } from './config.js';
import { pool } from './db/pool.js';

const server = app.listen(config.port, () => {
  console.log(`API listening on port ${config.port}`);
});

// Hosting platforms stop the process with SIGTERM on every redeploy.
// Finish the requests in flight, close the database pool, then exit.
function shutDown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on('SIGTERM', shutDown);
process.on('SIGINT', shutDown);
