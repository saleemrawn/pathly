import { describe, expect, test } from 'vitest';
import { workspaceSchema } from './workspace.js';

const WORKSPACE = {
  id: '0190a5c0-0000-7000-8000-000000000001',
  createdAt: '2026-12-29T10:00:00.000Z',
};

describe('workspaceSchema', () => {
  test('accepts a workspace', () => {
    expect(workspaceSchema.parse(WORKSPACE)).toEqual(WORKSPACE);
  });

  test('rejects an id that is not a UUID', () => {
    expect(workspaceSchema.safeParse({ ...WORKSPACE, id: '1' }).success).toBe(false);
  });

  test('rejects a creation date that is not an ISO date and time', () => {
    expect(workspaceSchema.safeParse({ ...WORKSPACE, createdAt: 'yesterday' }).success).toBe(false);
  });
});
