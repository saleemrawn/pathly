import { migrateTestDatabase } from '../apps/api/test/migrate';

export default function globalSetup(): void {
  migrateTestDatabase();
}
