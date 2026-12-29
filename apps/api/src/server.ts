import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { config } from './core/config.js';
import { prisma } from './core/db.js';

const WEB_DIR = fileURLToPath(new URL('../../web/dist', import.meta.url));
const SHUTDOWN_TIMEOUT_MS = 10_000;

const app = createApp(config.nodeEnv === 'production' ? { webDir: WEB_DIR } : {});

const server = app.listen(config.port, config.host, (error) => {
  if (error) {
    console.error(`Pathly could not start on port ${config.port}:`, error.message);
    process.exit(1);
  }
  console.log(`Pathly is running at ${config.allowedOrigins[0]}`);
});

function shutDown(): void {
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  server.close(() => {
    prisma.$disconnect().then(
      () => process.exit(0),
      (error: unknown) => {
        console.error('Pathly did not shut down cleanly:', error);
        process.exit(1);
      },
    );
  });
  server.closeIdleConnections();
}

process.once('SIGINT', shutDown);
process.once('SIGTERM', shutDown);
