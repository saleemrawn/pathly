import { defineConfig } from 'prisma/config';
import { loadEnvFile } from './src/core/envFile.js';

loadEnvFile();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Not Prisma's `env()`, which throws when the variable is missing: `prisma generate` runs while
  // the Docker image is built, when there is no database yet.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
