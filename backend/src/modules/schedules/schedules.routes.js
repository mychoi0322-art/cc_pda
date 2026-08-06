import { Router } from 'express';

import { createAuthenticate } from '../../middlewares/authenticate.js';
import { requireRoles } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { createAuthRepository } from '../auth/auth.repository.js';
import { createAuthService } from '../auth/auth.service.js';
import { roles } from '../auth/roles.js';
import { createProjectsRepository } from '../projects/projects.repository.js';
import { createUsersRepository } from '../users/users.repository.js';
import { createScheduleAssignmentsRepository } from './schedule-assignments.repository.js';
import { createScheduleAssignmentsService } from './schedule-assignments.service.js';
import { createSchedulesRepository } from './schedules.repository.js';
import { createSchedulesService } from './schedules.service.js';

const scheduleManagerRoles = [roles.headAdmin, roles.developerAdmin, roles.branchManager];

export function createSchedulesRouter({
  authService = createAuthService({ repository: createAuthRepository() }),
  schedulesService = createSchedulesService({
    repository: createSchedulesRepository(),
    projectsRepository: createProjectsRepository(),
  }),
  scheduleAssignmentsService = createScheduleAssignmentsService({
    repository: createScheduleAssignmentsRepository(),
    schedulesRepository: createSchedulesRepository(),
    usersRepository: createUsersRepository(),
  }),
} = {}) {
  const router = Router();
  const authenticate = createAuthenticate(authService);
  const authorizeScheduleManager = [
    authenticate,
    requireRoles(scheduleManagerRoles),
  ];

  router.get(
    '/',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      const schedules = await schedulesService.listSchedules(req.user, req.query);
      res.json({ schedules });
    }),
  );

  router.get(
    '/my',
    authenticate,
    asyncHandler(async (req, res) => {
      const schedules = await schedulesService.listMySchedules(req.user, req.query);
      res.json({ schedules });
    }),
  );

  router.post(
    '/:scheduleId/assignees',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      const assignee = await scheduleAssignmentsService.addAssignee(
        req.user,
        req.params.scheduleId,
        req.body?.userId,
      );
      res.status(201).json({ assignee });
    }),
  );

  router.get(
    '/:scheduleId/assignees',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      const assignees = await scheduleAssignmentsService.listAssignees(
        req.user,
        req.params.scheduleId,
      );
      res.json({ assignees });
    }),
  );

  router.delete(
    '/:scheduleId/assignees/:userId',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      await scheduleAssignmentsService.removeAssignee(
        req.user,
        req.params.scheduleId,
        req.params.userId,
      );
      res.status(204).send();
    }),
  );

  router.post(
    '/:scheduleId/confirm',
    authenticate,
    asyncHandler(async (req, res) => {
      const confirmation = await scheduleAssignmentsService.confirmSchedule(
        req.user,
        req.params.scheduleId,
      );
      res.status(201).json({ confirmation });
    }),
  );

  router.post(
    '/',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      const schedule = await schedulesService.createSchedule(req.user, req.body ?? {});
      res.status(201).json({ schedule });
    }),
  );

  router.get(
    '/:scheduleId',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      const schedule = await schedulesService.getSchedule(req.user, req.params.scheduleId);
      res.json({ schedule });
    }),
  );

  router.patch(
    '/:scheduleId',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      const schedule = await schedulesService.updateSchedule(
        req.user,
        req.params.scheduleId,
        req.body ?? {},
      );
      res.json({ schedule });
    }),
  );

  router.patch(
    '/:scheduleId/status',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      const schedule = await schedulesService.updateScheduleStatus(
        req.user,
        req.params.scheduleId,
        req.body?.status,
      );
      res.json({ schedule });
    }),
  );

  router.delete(
    '/:scheduleId',
    authorizeScheduleManager,
    asyncHandler(async (req, res) => {
      const schedule = await schedulesService.cancelSchedule(req.user, req.params.scheduleId);
      res.json({ schedule });
    }),
  );

  return router;
}
