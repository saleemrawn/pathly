import { Router } from 'express';
import {
  closeOne,
  listApplications,
  moveOne,
  removeOne,
  reopenOne,
  saveJob,
  showApplication,
} from './applications.controller.js';

export const applicationsRouter = Router()
  .get('/', listApplications)
  .post('/', saveJob)
  .get('/:id', showApplication)
  .delete('/:id', removeOne)
  .put('/:id/stage', moveOne)
  .post('/:id/close', closeOne)
  .post('/:id/reopen', reopenOne);
