import { defineConfig, devices } from '@playwright/test';
import { loadEnvFile } from '../apps/api/src/core/envFile';
import { resolveTestDatabaseUrl } from '../apps/api/src/core/databaseUrl';
import { E2E_PORT, E2E_URL, ROOT_DIR } from './env';

const isCI = Boolean(process.env.CI);
const SERVER_START_TIMEOUT_MS = 120_000;

loadEnvFile();

/** Tests the built app, served as it is in Docker, against the test database. */
export default defineConfig({
  testDir: '.',
  outputDir: './test-results',
  globalSetup: './global-setup.ts',
  // One shared database: flows run one at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: [['list'], ['html', { outputFolder: './playwright-report', open: 'never' }]],
  use: { baseURL: E2E_URL, trace: 'retain-on-failure' },
  // Starts before globalSetup. That is safe: the API uses no database until a request needs it.
  webServer: {
    command: 'npm run build && npm run start -w @pathly/api',
    cwd: ROOT_DIR,
    url: `${E2E_URL}/api/health`,
    env: {
      NODE_ENV: 'production',
      PORT: String(E2E_PORT),
      ALLOWED_ORIGINS: E2E_URL,
      DATABASE_URL: resolveTestDatabaseUrl(process.env),
    },
    reuseExistingServer: false,
    timeout: SERVER_START_TIMEOUT_MS,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
