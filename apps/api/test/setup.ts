import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../src/core/db.js';
import { emptyDatabase } from './emptyDatabase.js';

beforeEach(async () => {
  await emptyDatabase(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});
