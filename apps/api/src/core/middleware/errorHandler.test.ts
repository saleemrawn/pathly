import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createDatabaseClient } from '../db.js';
import { AppError } from '../errors.js';
import { errorHandler } from './errorHandler.js';

/** Nothing listens on port 1. */
const UNREACHABLE_DATABASE_URL = 'postgresql://nobody:secret-word@127.0.0.1:1/pathly_test';

/** An app whose only route fails with `error`. */
function failingApp(error: unknown) {
  return express()
    .get('/', () => {
      throw error;
    })
    .use(errorHandler);
}

describe('errorHandler', () => {
  const logged = vi.spyOn(console, 'error');

  beforeEach(() => {
    logged.mockImplementation(() => {});
  });

  afterEach(() => {
    logged.mockReset();
  });

  test('sends an expected error with its own status and message', async () => {
    const response = await request(failingApp(new AppError('NOT_FOUND', 'No such job.'))).get('/');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'No such job.' } });
    expect(logged).not.toHaveBeenCalled();
  });

  test('hides the details of an unexpected error and logs them', async () => {
    const response = await request(failingApp(new Error('secret table name'))).get('/');

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({ error: { code: 'INTERNAL' } });
    expect(response.text).not.toContain('secret table name');
    expect(logged).toHaveBeenCalledOnce();
  });

  test('says so when the database cannot be reached, without its address', async () => {
    const database = createDatabaseClient(UNREACHABLE_DATABASE_URL);
    const failure: unknown = await database.workspace.count().catch((error: unknown) => error);

    const response = await request(failingApp(failure)).get('/');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ error: { code: 'DATABASE_UNAVAILABLE' } });
    expect(response.text).not.toContain('127.0.0.1');
    expect(JSON.stringify(logged.mock.calls)).not.toContain('secret-word');
  });

  test('copes with something thrown that is not an error', async () => {
    const response = await request(failingApp('a string')).get('/');

    expect(response.status).toBe(500);
  });
});
