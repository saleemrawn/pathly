import { jobInputSchema, type JobList } from '@pathly/shared';
import type { RequestHandler } from 'express';
import { parseBody } from '../../core/validate.js';
import { getCurrentWorkspace } from '../workspace/index.js';
import { createJob, deleteJob, findJobs, getJob, updateJob } from './jobs.service.js';

interface JobParams {
  id: string;
}

export const listJobs: RequestHandler = async (_req, res) => {
  const workspace = await getCurrentWorkspace();
  const body: JobList = { jobs: await findJobs(workspace.id) };
  res.json(body);
};

export const addJob: RequestHandler = async (req, res) => {
  const input = parseBody(jobInputSchema, req.body);
  const workspace = await getCurrentWorkspace();
  res.status(201).json(await createJob(workspace.id, input));
};

export const showJob: RequestHandler<JobParams> = async (req, res) => {
  const workspace = await getCurrentWorkspace();
  res.json(await getJob(workspace.id, req.params.id));
};

export const editJob: RequestHandler<JobParams> = async (req, res) => {
  const input = parseBody(jobInputSchema, req.body);
  const workspace = await getCurrentWorkspace();
  res.json(await updateJob(workspace.id, req.params.id, input));
};

export const removeJob: RequestHandler<JobParams> = async (req, res) => {
  const workspace = await getCurrentWorkspace();
  await deleteJob(workspace.id, req.params.id);
  res.status(204).end();
};
