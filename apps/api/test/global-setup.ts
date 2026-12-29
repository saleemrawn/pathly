import { migrateTestDatabase } from './migrate.js';

/** Applies migrations to the test database, once per run. */
export default function setup(): void {
  migrateTestDatabase();
}
