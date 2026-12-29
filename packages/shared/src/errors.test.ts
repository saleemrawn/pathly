import { describe, expect, test } from 'vitest';
import { apiErrorSchema } from './errors.js';

describe('apiErrorSchema', () => {
  test('accepts an error with a known code', () => {
    const body = { error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is down.' } };

    expect(apiErrorSchema.parse(body)).toEqual(body);
  });

  test('rejects an unknown code', () => {
    const body = { error: { code: 'TEAPOT', message: 'Short and stout.' } };

    expect(apiErrorSchema.safeParse(body).success).toBe(false);
  });
});
