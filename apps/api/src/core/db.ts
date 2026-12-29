import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { config } from './config.js';

/** Prisma's connection errors are P1000 to P1017; some network errors keep Node's code instead. */
const CONNECTION_ERROR_CODE = /^(P1\d{3}|E[A-Z_]+)$/;

/** The PostgreSQL driver gives these no code: it stopped waiting, or the database hung up. */
const CONNECTION_ERROR_MESSAGE = /^(Connection terminated|timeout exceeded when trying to connect)/;

/** Without a limit, a request would wait forever for a database that does not answer. */
const CONNECTION_TIMEOUT_MS = 5000;

export function createDatabaseClient(
  databaseUrl: string,
  connectionTimeoutMs: number = CONNECTION_TIMEOUT_MS,
): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: databaseUrl,
      connectionTimeoutMillis: connectionTimeoutMs,
    }),
    // Longer formats copy the values of a failed query, such as notes, into the message.
    errorFormat: 'minimal',
  });
}

export const prisma = createDatabaseClient(config.databaseUrl);

/** True when a query failed because the database could not be reached or opened. */
export function isDatabaseUnavailable(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return CONNECTION_ERROR_CODE.test(error.code);
  }
  return error instanceof Error && CONNECTION_ERROR_MESSAGE.test(error.message);
}
