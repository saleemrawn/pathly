import { Router } from 'express';
import { showCurrentWorkspace } from './workspace.controller.js';

export const workspaceRouter = Router().get('/', showCurrentWorkspace);
