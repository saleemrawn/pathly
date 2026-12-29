import { workspaceSchema } from '@pathly/shared';
import { describe, expect, test } from 'vitest';
import { get } from '../../../test/request.js';
import { prisma } from '../../core/db.js';

describe('GET /api/workspace', () => {
  test('creates the workspace the first time', async () => {
    const response = await get('/api/workspace');

    expect(response.status).toBe(200);
    expect(workspaceSchema.safeParse(response.body).success).toBe(true);
    expect(await prisma.workspace.count()).toBe(1);
  });

  test('returns the same workspace every time after that', async () => {
    const first = await get('/api/workspace');
    const second = await get('/api/workspace');

    expect(second.body).toEqual(first.body);
    expect(await prisma.workspace.count()).toBe(1);
  });

  test('creates only one workspace when several requests arrive together', async () => {
    const responses = await Promise.all(Array.from({ length: 8 }, () => get('/api/workspace')));

    expect(responses.map(({ status }) => status)).toEqual(Array(8).fill(200));
    expect(await prisma.workspace.count()).toBe(1);
  });
});
