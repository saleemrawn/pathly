import { delay, http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import { server } from '@/test/server';
import { ApiError, getJson } from './client';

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
