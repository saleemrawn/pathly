import { describe, expect, test } from 'vitest';
import { parseConfig } from './config.js';

const DATABASE_URL = 'postgresql://me:secret@localhost:5432/pathly';

describe('parseConfig', () => {
  test('uses safe defaults: this computer only, on port 4000', () => {
    const config = parseConfig({ DATABASE_URL });

    expect(config).toMatchObject({
      nodeEnv: 'development',
      host: '127.0.0.1',
      port: 4000,
      databaseUrl: DATABASE_URL,
      allowedOrigins: ['http://localhost:4000', 'http://127.0.0.1:4000'],
    });
  });

  test('allows its own port when only the port changes', () => {
    expect(parseConfig({ DATABASE_URL, PORT: '4100' }).allowedOrigins).toEqual([
      'http://localhost:4100',
      'http://127.0.0.1:4100',
    ]);
  });

  test('reads extra allowed origins as a list', () => {
    const config = parseConfig({
      DATABASE_URL,
      ALLOWED_ORIGINS: 'http://localhost:4000, http://localhost:5173/',
    });

    expect(config.allowedOrigins).toEqual(['http://localhost:4000', 'http://localhost:5173']);
  });

  test.each([
    ['DATABASE_URL', {}],
    ['DATABASE_URL', { DATABASE_URL: 'mysql://localhost/pathly' }],
    ['PORT', { DATABASE_URL, PORT: 'four' }],
    ['PORT', { DATABASE_URL, PORT: '70000' }],
    ['ALLOWED_ORIGINS', { DATABASE_URL, ALLOWED_ORIGINS: '*' }],
    ['ALLOWED_ORIGINS', { DATABASE_URL, ALLOWED_ORIGINS: ' , ' }],
    ['NODE_ENV', { DATABASE_URL, NODE_ENV: 'staging' }],
  ])('names %s when it is wrong', (name, env) => {
    expect(() => parseConfig(env)).toThrow(name);
  });

  test('never repeats a wrong value, which could hold a password', () => {
    const attempt = () => parseConfig({ DATABASE_URL: 'mysql://me:secret-word@localhost/pathly' });

    expect(attempt).toThrow();
    expect(attempt).not.toThrow(/secret-word/);
  });

  test('uses the test database under test', () => {
    const DATABASE_URL_TEST = 'postgresql://me:secret@localhost:5432/pathly_test';

    expect(parseConfig({ NODE_ENV: 'test', DATABASE_URL, DATABASE_URL_TEST }).databaseUrl).toBe(
      DATABASE_URL_TEST,
    );
  });

  test('refuses to run under test without a separate test database', () => {
    expect(() => parseConfig({ NODE_ENV: 'test', DATABASE_URL })).toThrow(/DATABASE_URL_TEST/);
  });
});
