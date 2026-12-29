import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import { AppError } from './errors.js';
import { parseBody } from './validate.js';

const schema = z.object({ name: z.string().trim(), email: z.email() });

describe('parseBody', () => {
  test('returns the checked body', () => {
    const body = { name: ' Sam ', email: 'sam@example.com' };

    expect(parseBody(schema, body)).toEqual({ name: 'Sam', email: 'sam@example.com' });
  });

  test('names the wrong fields without repeating what was in them', () => {
    const parse = () => parseBody(schema, { name: 'Sam', email: 'private words' });

    expect(parse).toThrow(new AppError('BAD_REQUEST', 'Some details are missing or wrong: email.'));
  });

  test('refuses a request without a body', () => {
    expect(() => parseBody(schema, undefined)).toThrow(AppError);
  });
});
