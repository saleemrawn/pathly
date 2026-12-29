import { createServer, type AddressInfo, type Server, type Socket } from 'node:net';
import { afterEach, describe, expect, test } from 'vitest';
import { createDatabaseClient, isDatabaseUnavailable, prisma } from './db.js';

const SHORT_TIMEOUT_MS = 100;

/** The error from a query to a database at this address. */
async function failureOf(databaseUrl: string): Promise<unknown> {
  const client = createDatabaseClient(databaseUrl, SHORT_TIMEOUT_MS);
  try {
    return await client.workspace.count().catch((error: unknown) => error);
  } finally {
    await client.$disconnect();
  }
}

describe('isDatabaseUnavailable', () => {
  let fake: Server | undefined;

  /** Starts something that is not a database, and returns its address. */
  async function listen(onConnection: (socket: Socket) => void): Promise<string> {
    const server = createServer((socket) => {
      socket.on('error', () => {});
      onConnection(socket);
    });
    fake = server;
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    return `postgresql://nobody@127.0.0.1:${(server.address() as AddressInfo).port}/pathly_test`;
  }

  afterEach(() => {
    fake?.close();
    fake = undefined;
  });

  test('recognises a database that is not running', async () => {
    expect(isDatabaseUnavailable(await failureOf('postgresql://nobody@127.0.0.1:1/x'))).toBe(true);
  });

  test('recognises a database that never answers', async () => {
    const url = await listen(() => {});

    expect(isDatabaseUnavailable(await failureOf(url))).toBe(true);
  });

  test('recognises a database that hangs up', async () => {
    const url = await listen((socket) => socket.destroy());

    expect(isDatabaseUnavailable(await failureOf(url))).toBe(true);
  });

  test('does not mistake a failed query for a missing database', async () => {
    const where = { id: '00000000-0000-4000-8000-00000000ffff' };
    const error: unknown = await prisma.workspace
      .findUniqueOrThrow({ where })
      .catch((reason: unknown) => reason);

    expect(isDatabaseUnavailable(error)).toBe(false);
    expect(isDatabaseUnavailable(new Error('Something else'))).toBe(false);
  });
});
