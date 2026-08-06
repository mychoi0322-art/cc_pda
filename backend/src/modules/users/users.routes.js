import { Router } from 'express';

import { createAuthenticate } from '../../middlewares/authenticate.js';
import { requireRoles } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { createAuthRepository } from '../auth/auth.repository.js';
import { createAuthService } from '../auth/auth.service.js';
import { roles } from '../auth/roles.js';
import { createUsersRepository } from './users.repository.js';
import { createUsersService } from './users.service.js';

const userManagerRoles = [roles.headAdmin, roles.developerAdmin, roles.branchManager];

export function createUsersRouter({
  authService = createAuthService({ repository: createAuthRepository() }),
  usersService = createUsersService({ repository: createUsersRepository() }),
} = {}) {
  const router = Router();
  const authorizeUserManager = [
    createAuthenticate(authService),
    requireRoles(userManagerRoles),
  ];

  router.get(
    '/',
    authorizeUserManager,
    asyncHandler(async (req, res) => {
      const users = await usersService.listUsers(req.user);
      res.json({ users });
    }),
  );

  router.post(
    '/',
    authorizeUserManager,
    asyncHandler(async (req, res) => {
      const user = await usersService.createUser(req.user, req.body ?? {});
      res.status(201).json({ user });
    }),
  );

  router.get(
    '/:userId',
    authorizeUserManager,
    asyncHandler(async (req, res) => {
      const user = await usersService.getUser(req.user, req.params.userId);
      res.json({ user });
    }),
  );

  router.patch(
    '/:userId',
    authorizeUserManager,
    asyncHandler(async (req, res) => {
      const user = await usersService.updateUser(req.user, req.params.userId, req.body ?? {});
      res.json({ user });
    }),
  );

  router.patch(
    '/:userId/status',
    authorizeUserManager,
    asyncHandler(async (req, res) => {
      const user = await usersService.updateUserStatus(
        req.user,
        req.params.userId,
        req.body?.status,
      );
      res.json({ user });
    }),
  );

  router.delete(
    '/:userId',
    authorizeUserManager,
    asyncHandler(async (req, res) => {
      const user = await usersService.deactivateUser(req.user, req.params.userId);
      res.json({ user });
    }),
  );

  return router;
}
