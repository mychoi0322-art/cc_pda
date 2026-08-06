import { Router } from 'express';

import { createAuthenticate } from '../../middlewares/authenticate.js';
import { requireRoles } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { createAuthRepository } from '../auth/auth.repository.js';
import { createAuthService } from '../auth/auth.service.js';
import { adminRoles } from '../auth/roles.js';
import { createBranchesRepository } from './branches.repository.js';
import { createBranchesService } from './branches.service.js';

export function createBranchesRouter({
  authService = createAuthService({ repository: createAuthRepository() }),
  branchesService = createBranchesService({ repository: createBranchesRepository() }),
} = {}) {
  const router = Router();
  const authorizeAdmin = [
    createAuthenticate(authService),
    requireRoles(adminRoles),
  ];

  router.get(
    '/',
    authorizeAdmin,
    asyncHandler(async (req, res) => {
      const branches = await branchesService.listBranches();
      res.json({ branches });
    }),
  );

  router.post(
    '/',
    authorizeAdmin,
    asyncHandler(async (req, res) => {
      const branch = await branchesService.createBranch(req.body ?? {});
      res.status(201).json({ branch });
    }),
  );

  router.patch(
    '/:branchId',
    authorizeAdmin,
    asyncHandler(async (req, res) => {
      const branch = await branchesService.updateBranch(req.params.branchId, req.body ?? {});
      res.json({ branch });
    }),
  );

  router.patch(
    '/:branchId/status',
    authorizeAdmin,
    asyncHandler(async (req, res) => {
      const branch = await branchesService.updateBranchStatus(
        req.params.branchId,
        req.body?.status,
      );
      res.json({ branch });
    }),
  );

  return router;
}
