import express from 'express';

import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createBranchesRouter } from './modules/branches/branches.routes.js';
import { createConstructionTypesRouter } from './modules/constructionTypes/construction-types.routes.js';
import healthRouter from './modules/health/health.routes.js';
import { createProjectsRouter } from './modules/projects/projects.routes.js';
import { createSchedulesRouter } from './modules/schedules/schedules.routes.js';
import { createUsersRouter } from './modules/users/users.routes.js';

export function createApp({
  authRouter = createAuthRouter(),
  branchesRouter = createBranchesRouter(),
  constructionTypesRouter = createConstructionTypesRouter(),
  projectsRouter = createProjectsRouter(),
  schedulesRouter = createSchedulesRouter(),
  usersRouter = createUsersRouter(),
} = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json());

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/branches', branchesRouter);
  app.use('/api/v1', constructionTypesRouter);
  app.use('/api/v1/projects', projectsRouter);
  app.use('/api/v1/schedules', schedulesRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/health', healthRouter);

  app.use((req, res) => {
    res.status(404).json({
      status: 'error',
      message: 'Not found',
    });
  });

  app.use((err, req, res, next) => {
    if (res.headersSent) {
      return next(err);
    }

    const statusCode = err.statusCode ?? 500;

    return res.status(statusCode).json({
      status: 'error',
      message: statusCode === 500 ? 'Internal server error' : err.message,
    });
  });

  return app;
}
