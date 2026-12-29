import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { get, post } from '../test/request.js';
import { createApp } from './app.js';

const PAGE = '<!doctype html><title>Pathly</title>';

describe('the API', () => {
  test('answers the health check without using the database', async () => {
    const response = await get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  test('sends API responses that must not be cached', async () => {
    const response = await get('/api/health');

    expect(response.headers['cache-control']).toBe('no-store');
  });

  test('answers an unknown API address with a JSON error', async () => {
    const response = await get('/api/nothing-here');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  test('answers unreadable JSON with an error that repeats none of it', async () => {
    const response = await post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"note": "private words"');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'BAD_REQUEST' } });
    expect(response.text).not.toContain('private words');
  });

  test('sets a strict content security policy that still works over http', async () => {
    const policy = (await get('/api/health')).headers['content-security-policy'];

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toContain('unsafe-inline');
    expect(policy).not.toContain('upgrade-insecure-requests');
  });
});

describe('the web app', () => {
  let webDir: string;

  beforeAll(async () => {
    webDir = await mkdtemp(join(tmpdir(), 'pathly-web-'));
    await mkdir(join(webDir, 'assets'));
    await writeFile(join(webDir, 'index.html'), PAGE);
    await writeFile(join(webDir, 'assets', 'app-1a2b3c.js'), 'export {};');
  });

  afterAll(async () => {
    await rm(webDir, { recursive: true });
  });

  test.each(['/', '/applications', '/applications/12?tab=notes'])(
    'serves the page at %s',
    async (path) => {
      const response = await get(path, createApp({ webDir }));

      expect(response.status).toBe(200);
      expect(response.text).toBe(PAGE);
      expect(response.headers['cache-control']).toBe('no-cache');
    },
  );

  test('lets the browser keep built files, whose names change with their contents', async () => {
    const response = await get('/assets/app-1a2b3c.js', createApp({ webDir }));

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toContain('immutable');
  });

  test('answers a missing file with 404, not the page', async () => {
    const response = await get('/assets/gone.js', createApp({ webDir }));

    expect(response.status).toBe(404);
  });

  test('answers an unknown API address with a JSON error, not the page', async () => {
    const response = await get('/api/nothing-here', createApp({ webDir }));

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });
});
