import { PrismaPg } from '@prisma/adapter-pg';
import { resolveTestDatabaseUrl } from '../src/core/databaseUrl.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { emptyDatabase } from './emptyDatabase.js';

/**
 * Empties the test database from outside the API's own tests. It makes its own connection, because
 * core/db.ts would connect to the owner's real database here.
 */
export async function emptyTestDatabase(): Promise<void> {
  const connectionString = resolveTestDatabaseUrl(process.env);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    await emptyDatabase(prisma);
  } finally {
    await prisma.$disconnect();
  }
}
