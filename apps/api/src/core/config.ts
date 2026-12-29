import { z } from 'zod';
import { isPostgresUrl, resolveTestDatabaseUrl } from './databaseUrl.js';
import { loadEnvFile } from './envFile.js';

type Env = Readonly<Record<string, string | undefined>>;

const DEFAULT_PORT = 4000;
const MAX_PORT = 65_535;
const HTTP_URL = z.url({ protocol: /^https?$/ });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Only this computer can connect. Docker overrides it, and compose.yaml limits access instead.
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(MAX_PORT).default(DEFAULT_PORT),
  DATABASE_URL: z.string().refine(isPostgresUrl, 'must be a PostgreSQL address'),
  ALLOWED_ORIGINS: z
    .string()
    .transform((list) => list.split(',').map((origin) => origin.trim()))
    .pipe(z.array(HTTP_URL.transform((url) => new URL(url).origin)))
    .optional(),
});

/** Checks the environment. Errors name the variable but never repeat its value. */
export function parseConfig(env: Env) {
  const isTest = env.NODE_ENV === 'test';
  const result = envSchema.safeParse(
    isTest ? { ...env, DATABASE_URL: resolveTestDatabaseUrl(env) } : env,
  );
  if (!result.success) {
    const problems = result.error.issues.map(
      ({ path, message }) => `  ${path.join('.')}: ${message}`,
    );
    throw new Error(`Some settings are missing or wrong:\n${problems.join('\n')}`);
  }

  const { NODE_ENV, HOST, PORT, DATABASE_URL, ALLOWED_ORIGINS } = result.data;
  return Object.freeze({
    nodeEnv: NODE_ENV,
    host: HOST,
    port: PORT,
    databaseUrl: DATABASE_URL,
    allowedOrigins: ALLOWED_ORIGINS ?? [`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`],
  });
}

loadEnvFile();

export const config = parseConfig(process.env);
