import { Router } from 'express';

import { createAuthenticate } from '../../middlewares/authenticate.js';
import { requireRoles } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { createAuthRepository } from '../auth/auth.repository.js';
import { createAuthService } from '../auth/auth.service.js';
import { roles } from '../auth/roles.js';
import { createProjectsRepository } from './projects.repository.js';
import { createProjectsService } from './projects.service.js';

const projectManagerRoles = [roles.headAdmin, roles.developerAdmin, roles.branchManager];

export function createProjectsRouter({
  authService = createAuthService({ repository: createAuthRepository() }),
  projectsService = createProjectsService({ repository: createProjectsRepository() }),
} = {}) {
  const router = Router();
  const authorizeProjectManager = [
    createAuthenticate(authService),
    requireRoles(projectManagerRoles),
  ];

  router.get(
    '/',
    authorizeProjectManager,
    asyncHandler(async (req, res) => {
      const projects = await projectsService.listProjects(req.user);
      res.json({ projects });
    }),
  );

  router.post(
    '/',
    authorizeProjectManager,
    asyncHandler(async (req, res) => {
      const project = await projectsService.createProject(req.user, req.body ?? {});
      res.status(201).json({ project });
    }),
  );

  router.get(
    '/:projectId',
    authorizeProjectManager,
    asyncHandler(async (req, res) => {
      const project = await projectsService.getProject(req.user, req.params.projectId);
      res.json({ project });
    }),
  );

  router.patch(
    '/:projectId',
    authorizeProjectManager,
    asyncHandler(async (req, res) => {
      const project = await projectsService.updateProject(
        req.user,
        req.params.projectId,
        req.body ?? {},
      );
      res.json({ project });
    }),
  );

  router.patch(
    '/:projectId/status',
    authorizeProjectManager,
    asyncHandler(async (req, res) => {
      const project = await projectsService.updateProjectStatus(
        req.user,
        req.params.projectId,
        req.body?.status,
      );
      res.json({ project });
    }),
  );

  router.delete(
    '/:projectId',
    authorizeProjectManager,
    asyncHandler(async (req, res) => {
      const project = await projectsService.cancelProject(req.user, req.params.projectId);
      res.json({ project });
    }),
  );

  return router;
}
