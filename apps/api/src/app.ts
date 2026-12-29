import express, { type Express, type RequestHandler } from 'express';
import helmet from 'helmet';
import { config } from './core/config.js';
import { errorHandler, notFoundHandler } from './core/middleware/errorHandler.js';
import { localOnly, sameSiteOnly } from './core/middleware/localOnly.js';
import { webApp } from './core/middleware/webApp.js';
import { applicationsRouter } from './features/applications/index.js';
import { healthRouter } from './features/health/index.js';
import { jobsRouter } from './features/jobs/index.js';
import { workspaceRouter } from './features/workspace/index.js';

interface AppOptions {
  /** The folder of the built web app. Left out in development, when Vite serves it. */
  webDir?: string;
}

/** Room for the longest job description, even where each character takes several bytes. */
const MAX_JSON_SIZE = '500kb';

const securityHeaders: RequestHandler = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  // The app is served over plain http on this computer, which this header would break.
  strictTransportSecurity: false,
});

const noStore: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};

export function createApp({ webDir }: AppOptions = {}): Express {
  const api = express
    .Router()
    .use(noStore, sameSiteOnly, express.json({ limit: MAX_JSON_SIZE }))
    .use('/applications', applicationsRouter)
    .use('/health', healthRouter)
    .use('/jobs', jobsRouter)
    .use('/workspace', workspaceRouter)
    .use(notFoundHandler);

  const app = express();
  app.use(securityHeaders, localOnly(config.allowedOrigins));
  app.use('/api', api);
  if (webDir !== undefined) app.use(webApp(webDir));
  app.use(notFoundHandler, errorHandler);
  return app;
}
