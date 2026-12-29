import type { RequestHandler } from 'express';
import { getCurrentWorkspace } from './workspace.service.js';

export const showCurrentWorkspace: RequestHandler = async (_req, res) => {
  res.json(await getCurrentWorkspace());
};
