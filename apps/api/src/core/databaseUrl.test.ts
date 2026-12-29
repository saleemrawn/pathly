import { describe, expect, test } from 'vitest';
import { resolveTestDatabaseUrl } from './databaseUrl.js';

const REAL = 'postgresql://me:secret@localhost:5432/pathly';
const TEST = 'postgresql://me:secret@localhost:5432/pathly_test';

describe('resolveTestDatabaseUrl', () => {
  test('returns the test database when it is separate from the real one', () => {
    expect(resolveTestDatabaseUrl({ DATABASE_URL: REAL, DATABASE_URL_TEST: TEST })).toBe(TEST);
  });

  test('works when no real database is configured', () => {
    expect(resolveTestDatabaseUrl({ DATABASE_URL_TEST: TEST })).toBe(TEST);
  });

  test.each([undefined, '', '  '])('refuses a missing test database (%j)', (value) => {
    expect(() => resolveTestDatabaseUrl({ DATABASE_URL: REAL, DATABASE_URL_TEST: value })).toThrow(
      /DATABASE_URL_TEST is not set/,
    );
  });

  // The driver reads addresses in many ways, so an equal name is refused wherever it seems to be.
  test.each([
    ['the same address', 'postgresql://me:secret@localhost:5432/pathly_test'],
    ['another user', 'postgresql://other:pw@localhost:5432/pathly_test'],
    ['another protocol name', 'postgres://me:secret@localhost:5432/pathly_test'],
    ['another name for this computer', 'postgresql://me:secret@127.0.1.1:5432/pathly_test'],
    ['another port', 'postgresql://me:secret@localhost:6000/pathly_test?port=5432'],
    ['another host', 'postgresql://me:secret@db.example:5432/pathly_test'],
    ['an encoded name', 'postgresql://me:secret@localhost:5432/pathly%5Ftest'],
  ])('refuses the name of the real database, written with %s', (_case, real) => {
    expect(() => resolveTestDatabaseUrl({ DATABASE_URL: real, DATABASE_URL_TEST: TEST })).toThrow(
      /same name/,
    );
  });

  test('knows that an address without a name means the database named after the user', () => {
    expect(() =>
      resolveTestDatabaseUrl({
        DATABASE_URL: 'postgresql://pathly_test@localhost',
        DATABASE_URL_TEST: TEST,
      }),
    ).toThrow(/same name/);
  });

  test.each(['pathly', 'latest', 'contest', ''])(
    'refuses a database called "%s", which does not say it is for tests',
    (name) => {
      expect(() =>
        resolveTestDatabaseUrl({ DATABASE_URL_TEST: `postgresql://me@localhost/${name}` }),
      ).toThrow(/word "test"/);
    },
  );

  test.each(['test', 'pathly_test', 'test-pathly', 'PATHLY_TEST'])('accepts "%s"', (name) => {
    const url = `postgresql://me@localhost/${name}`;

    expect(resolveTestDatabaseUrl({ DATABASE_URL: REAL, DATABASE_URL_TEST: url })).toBe(url);
  });

  test('refuses an address it cannot read, without repeating the password', () => {
    const attempt = () => resolveTestDatabaseUrl({ DATABASE_URL_TEST: 'me:secret-word@test' });

    expect(attempt).toThrow(/not a PostgreSQL address/);
    expect(attempt).not.toThrow(/secret-word/);
  });
});
