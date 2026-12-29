import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from '../src/core/envFile.js';
import { resolveTestDatabaseUrl } from '../src/core/databaseUrl.js';

const API_DIR = fileURLToPath(new URL('..', import.meta.url));

/** Applies migrations to the test database and returns its address. */
export function migrateTestDatabase(): string {
  loadEnvFile();
  const databaseUrl = resolveTestDatabaseUrl(process.env);
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: API_DIR,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  return databaseUrl;
}
