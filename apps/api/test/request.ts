import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';

/** The address the browser uses: supertest's own random port is refused by `localOnly`. */
const HOST = 'localhost:4000';

export const get = (path: string, app: Express = createApp()) =>
  request(app).get(path).set('Host', HOST);

export const post = (path: string, app: Express = createApp()) =>
  request(app).post(path).set('Host', HOST);

export const put = (path: string, app: Express = createApp()) =>
  request(app).put(path).set('Host', HOST);

export const del = (path: string, app: Express = createApp()) =>
  request(app).delete(path).set('Host', HOST);
