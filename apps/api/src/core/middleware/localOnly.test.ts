import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';

const ALLOWED_HOST = 'localhost:4000';
const ALLOWED_ORIGIN = 'http://localhost:4000';

const getHealth = (headers: Record<string, string>) =>
  request(createApp()).get('/api/health').set(headers);

describe('localOnly', () => {
  test.each([
    ['this computer by name', { Host: ALLOWED_HOST }],
    ['this computer by address', { Host: '127.0.0.1:4000' }],
    ['the app itself', { Host: ALLOWED_HOST, Origin: ALLOWED_ORIGIN }],
    ['the app, as the browser labels it', { Host: ALLOWED_HOST, 'Sec-Fetch-Site': 'same-origin' }],
    ['an address typed by the user', { Host: ALLOWED_HOST, 'Sec-Fetch-Site': 'none' }],
  ])('allows %s', async (_case, headers) => {
    const response = await getHealth(headers);

    expect(response.status).toBe(200);
  });

  test.each([
    // DNS rebinding: a hostile name that points at this computer.
    ['an unexpected host', { Host: 'evil.example:4000' }],
    ['another port on this computer', { Host: 'localhost:9999' }],
    ['a host that only starts the same', { Host: 'localhost:4000.evil.example' }],
    ['another website', { Host: ALLOWED_HOST, Origin: 'https://evil.example' }],
    ['another local app', { Host: ALLOWED_HOST, Origin: 'http://localhost:3000' }],
    ['a hidden origin', { Host: ALLOWED_HOST, Origin: 'null' }],
    ['another website without an origin', { Host: ALLOWED_HOST, 'Sec-Fetch-Site': 'cross-site' }],
    ['another local app without an origin', { Host: ALLOWED_HOST, 'Sec-Fetch-Site': 'same-site' }],
  ])('refuses %s', async (_case, headers) => {
    const response = await getHealth(headers);

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
  });

  test('gives other websites no permission to read responses', async () => {
    const response = await getHealth({ Host: ALLOWED_HOST });

    expect(response.headers).not.toHaveProperty('access-control-allow-origin');
  });

  test('lets a link on another website open the app itself', async () => {
    const response = await request(createApp())
      .get('/')
      .set({ Host: ALLOWED_HOST, 'Sec-Fetch-Site': 'cross-site' });

    expect(response.status).not.toBe(403);
  });
});
