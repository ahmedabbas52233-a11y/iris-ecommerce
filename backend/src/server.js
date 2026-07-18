import { config } from './config.js';
import { createApp } from './app.js';
import { pool } from './db.js';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`IRIS backend listening on http://localhost:${config.port} (${config.nodeEnv})`);
});

// Without this, a container orchestrator's SIGTERM during a deploy kills
// in-flight requests and leaks Postgres connections instead of draining
// cleanly.
async function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  // Don't hang forever if something's stuck.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
