import { migrateTestDatabase } from '../apps/api/test/migrate';

export default async function globalSetup(): Promise<void> {
  migrateTestDatabase();
  // Loaded only now: it needs Prisma's generated client, which the build has just created.
  const { emptyTestDatabase } = await import('../apps/api/test/emptyTestDatabase');
  await emptyTestDatabase();
}
