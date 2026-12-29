type Env = Readonly<Record<string, string | undefined>>;

const POSTGRES_PROTOCOLS: ReadonlySet<string> = new Set(['postgres:', 'postgresql:']);
/** "test" as a word of its own: not "latest" or "contest". */
const TEST_NAME = /(^|[_-])test($|[_-])/i;

export function isPostgresUrl(value: string): boolean {
  return URL.canParse(value) && POSTGRES_PROTOCOLS.has(new URL(value).protocol);
}

/** The name of the database. Without one, PostgreSQL uses the name of the user. */
function databaseName(url: string): string {
  const { pathname, username } = new URL(url);
  return decodeURIComponent(pathname.slice(1) || username);
}

/**
 * The database the tests may empty. Throws unless it is clearly not the owner's real one
 * (SPEC.md section 9). Only names are compared: one database can be reached at many addresses, so
 * a different host or port proves nothing. Messages never include an address, which can hold a
 * password.
 */
export function resolveTestDatabaseUrl(env: Env): string {
  const testUrl = env.DATABASE_URL_TEST?.trim();
  if (!testUrl) {
    throw new Error('DATABASE_URL_TEST is not set. Tests need a database of their own to empty.');
  }
  if (!isPostgresUrl(testUrl)) {
    throw new Error('DATABASE_URL_TEST is not a PostgreSQL address.');
  }

  const testName = databaseName(testUrl);
  const realUrl = env.DATABASE_URL?.trim();
  if (realUrl && isPostgresUrl(realUrl) && databaseName(realUrl) === testName) {
    throw new Error(
      'DATABASE_URL_TEST has the same name as the database in DATABASE_URL. Tests empty it.',
    );
  }
  if (!TEST_NAME.test(testName)) {
    throw new Error('The database in DATABASE_URL_TEST needs the word "test" in its name.');
  }
  return testUrl;
}
