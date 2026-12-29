import { Router } from 'express';

/**
 * Says that the server is running. It leaves the database alone, so a hosting service that calls
 * it every few seconds does not keep the demo's database awake (SPEC.md section 9.1).
 */
export const healthRouter = Router().get('/', (_req, res) => {
  res.json({ status: 'ok' });
});
