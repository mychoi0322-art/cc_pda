import { Router } from 'express';

import { createAuthRepository } from './auth.repository.js';
import { createAuthService } from './auth.service.js';
import { createAuthenticate } from '../../middlewares/authenticate.js';
import { asyncHandler } from '../../utils/async-handler.js';

export function createAuthRouter({ authService = createAuthService({ repository: createAuthRepository() }) } = {}) {
  const router = Router();
  const authenticate = createAuthenticate(authService);

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const result = await authService.login(req.body ?? {});
      res.json(result);
    }),
  );

  router.post(
    '/refresh',
    asyncHandler(async (req, res) => {
      const result = await authService.refresh(req.body?.refreshToken);
      res.json(result);
    }),
  );

  router.post(
    '/logout',
    asyncHandler(async (req, res) => {
      await authService.logout(req.body?.refreshToken);
      res.status(204).send();
    }),
  );

  router.get('/me', authenticate, (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}
