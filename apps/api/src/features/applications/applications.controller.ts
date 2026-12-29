import {
  closeInputSchema,
  moveInputSchema,
  saveJobInputSchema,
  type ApplicationList,
} from '@pathly/shared';
import type { RequestHandler } from 'express';
import { parseBody } from '../../core/validate.js';
import { getCurrentWorkspace } from '../workspace/index.js';
import {
  closeApplication,
  findApplications,
  getApplication,
  moveApplication,
  removeApplication,
  reopenApplication,
  startApplication,
} from './applications.service.js';

interface ApplicationParams {
  id: string;
}

export const listApplications: RequestHandler = async (_req, res) => {
  const workspace = await getCurrentWorkspace();
  const body: ApplicationList = { applications: await findApplications(workspace.id) };
  res.json(body);
};

export const saveJob: RequestHandler = async (req, res) => {
  const { jobId } = parseBody(saveJobInputSchema, req.body);
  const workspace = await getCurrentWorkspace();
  res.status(201).json(await startApplication(workspace.id, jobId));
};

export const showApplication: RequestHandler<ApplicationParams> = async (req, res) => {
  const workspace = await getCurrentWorkspace();
  res.json(await getApplication(workspace.id, req.params.id));
};

export const moveOne: RequestHandler<ApplicationParams> = async (req, res) => {
  const { stage } = parseBody(moveInputSchema, req.body);
  const workspace = await getCurrentWorkspace();
  res.json(await moveApplication(workspace.id, req.params.id, stage));
};

export const closeOne: RequestHandler<ApplicationParams> = async (req, res) => {
  const { reason } = parseBody(closeInputSchema, req.body);
  const workspace = await getCurrentWorkspace();
  res.json(await closeApplication(workspace.id, req.params.id, reason));
};

export const reopenOne: RequestHandler<ApplicationParams> = async (req, res) => {
  const workspace = await getCurrentWorkspace();
  res.json(await reopenApplication(workspace.id, req.params.id));
};

export const removeOne: RequestHandler<ApplicationParams> = async (req, res) => {
  const workspace = await getCurrentWorkspace();
  await removeApplication(workspace.id, req.params.id);
  res.status(204).end();
};
