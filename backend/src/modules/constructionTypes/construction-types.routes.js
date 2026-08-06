import { Router } from 'express';

import { createAuthenticate } from '../../middlewares/authenticate.js';
import { requireRoles } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { createAuthRepository } from '../auth/auth.repository.js';
import { createAuthService } from '../auth/auth.service.js';
import { roles } from '../auth/roles.js';
import { createConstructionTypesRepository } from './construction-types.repository.js';
import { createConstructionTypesService } from './construction-types.service.js';

export function createConstructionTypesRouter({
  authService = createAuthService({ repository: createAuthRepository() }),
  constructionTypesService = createConstructionTypesService({
    repository: createConstructionTypesRepository(),
  }),
} = {}) {
  const router = Router();
  const authorizeDeveloper = [
    createAuthenticate(authService),
    requireRoles([roles.developerAdmin]),
  ];

  router.get(
    '/construction-types',
    authorizeDeveloper,
    asyncHandler(async (req, res) => {
      const constructionTypes = await constructionTypesService.listConstructionTypes();
      res.json({ constructionTypes });
    }),
  );

  router.post(
    '/construction-types',
    authorizeDeveloper,
    asyncHandler(async (req, res) => {
      const constructionType = await constructionTypesService.createConstructionType(req.body ?? {});
      res.status(201).json({ constructionType });
    }),
  );

  router.patch(
    '/construction-types/:typeId',
    authorizeDeveloper,
    asyncHandler(async (req, res) => {
      const constructionType = await constructionTypesService.updateConstructionType(
        req.params.typeId,
        req.body ?? {},
      );
      res.json({ constructionType });
    }),
  );

  router.patch(
    '/construction-types/:typeId/status',
    authorizeDeveloper,
    asyncHandler(async (req, res) => {
      const constructionType = await constructionTypesService.setConstructionTypeActive(
        req.params.typeId,
        req.body?.isActive,
      );
      res.json({ constructionType });
    }),
  );

  router.get(
    '/construction-types/:typeId/item-types',
    authorizeDeveloper,
    asyncHandler(async (req, res) => {
      const scheduleItemTypes = await constructionTypesService.listScheduleItemTypes(
        req.params.typeId,
      );
      res.json({ scheduleItemTypes });
    }),
  );

  router.post(
    '/construction-types/:typeId/item-types',
    authorizeDeveloper,
    asyncHandler(async (req, res) => {
      const scheduleItemType = await constructionTypesService.createScheduleItemType(
        req.params.typeId,
        req.body ?? {},
      );
      res.status(201).json({ scheduleItemType });
    }),
  );

  router.patch(
    '/schedule-item-types/:itemTypeId',
    authorizeDeveloper,
    asyncHandler(async (req, res) => {
      const scheduleItemType = await constructionTypesService.updateScheduleItemType(
        req.params.itemTypeId,
        req.body ?? {},
      );
      res.json({ scheduleItemType });
    }),
  );

  router.patch(
    '/schedule-item-types/:itemTypeId/status',
    authorizeDeveloper,
    asyncHandler(async (req, res) => {
      const scheduleItemType = await constructionTypesService.setScheduleItemTypeActive(
        req.params.itemTypeId,
        req.body?.isActive,
      );
      res.json({ scheduleItemType });
    }),
  );

  return router;
}
