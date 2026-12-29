import { Router } from 'express';
import { addJob, editJob, listJobs, removeJob, showJob } from './jobs.controller.js';

export const jobsRouter = Router()
  .get('/', listJobs)
  .post('/', addJob)
  .get('/:id', showJob)
  .put('/:id', editJob)
  .delete('/:id', removeJob);
