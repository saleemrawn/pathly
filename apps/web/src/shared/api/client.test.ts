import { delay, http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import { server } from '@/test/server';
import { ApiError, getJson, sendDelete, sendJson } from './client';

const PATH = '/api/thing';
const thingSchema = z.object({ name: z.string() });
const getThing = (signal = new AbortController().signal, timeoutMs?: number) =>
  getJson(PATH, thingSchema, signal, timeoutMs);

describe('getJson', () => {
  test('returns the checked answer', async () => {
    server.use(http.get(`*${PATH}`, () => HttpResponse.json({ name: 'a thing' })));

    await expect(getThing()).resolves.toEqual({ name: 'a thing' });
  });

  test('gives up on a server that never answers', async () => {
    server.use(http.get(`*${PATH}`, () => delay('infinite')));

    await expect(getThing(undefined, 20)).rejects.toMatchObject({ code: 'UNREACHABLE' });
  });

  test('passes on a cancelled request as it is, not as a problem to show', async () => {
    server.use(http.get(`*${PATH}`, () => delay('infinite')));
    const controller = new AbortController();
    const request = getThing(controller.signal);
    controller.abort();

    const error: unknown = await request.catch((reason: unknown) => reason);

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: 'AbortError' });
  });
});

describe('sendJson', () => {
  test.each(['POST', 'PUT'] as const)(
    'sends a %s and returns the checked answer',
    async (method) => {
      server.use(
        http.all(`*${PATH}`, async ({ request }) =>
          request.method === method
            ? HttpResponse.json(await request.json())
            : new HttpResponse(null, { status: 405 }),
        ),
      );

      await expect(sendJson(method, PATH, { name: 'new' }, thingSchema)).resolves.toEqual({
        name: 'new',
      });
    },
  );

  test('fails with the code the server gave', async () => {
    const body = { error: { code: 'BAD_REQUEST', message: 'Wrong.' } };
    server.use(http.post(`*${PATH}`, () => HttpResponse.json(body, { status: 400 })));

    await expect(sendJson('POST', PATH, {}, thingSchema)).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
  });

  test('fails when the server cannot be reached', async () => {
    server.use(http.post(`*${PATH}`, () => HttpResponse.error()));

    await expect(sendJson('POST', PATH, {}, thingSchema)).rejects.toMatchObject({
      code: 'UNREACHABLE',
    });
  });
});

describe('sendDelete', () => {
  test('accepts an answer without contents', async () => {
    server.use(http.delete(`*${PATH}`, () => new HttpResponse(null, { status: 204 })));

    await expect(sendDelete(PATH)).resolves.toBeUndefined();
  });

  test('fails with the code the server gave', async () => {
    const body = { error: { code: 'NOT_FOUND', message: 'Gone.' } };
    server.use(http.delete(`*${PATH}`, () => HttpResponse.json(body, { status: 404 })));

    await expect(sendDelete(PATH)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  test('fails when a server in between answers instead', async () => {
    server.use(http.delete(`*${PATH}`, () => new HttpResponse(null, { status: 502 })));

    await expect(sendDelete(PATH)).rejects.toMatchObject({ code: 'UNREACHABLE' });
  });
});
