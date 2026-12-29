import type { PrismaClient } from '../src/generated/prisma/client.js';
import { resolveTestDatabaseUrl } from '../src/core/databaseUrl.js';

/** Deletes every row of the test database. Checks again that it is the test database. */
export async function emptyDatabase(prisma: PrismaClient): Promise<void> {
  const [current] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
  const expected = decodeURIComponent(
    new URL(resolveTestDatabaseUrl(process.env)).pathname.slice(1),
  );
  if (current?.name !== expected) {
    throw new Error('Refusing to empty a database that is not the test database.');
  }
  await prisma.workspace.deleteMany();
}
