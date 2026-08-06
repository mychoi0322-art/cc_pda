import { HttpError } from '../../utils/http-error.js';
import { roles } from '../auth/roles.js';
import { dateRangeForView } from './schedule-filters.js';

const scheduleManagerRoles = new Set([roles.headAdmin, roles.developerAdmin, roles.branchManager]);
const unrestrictedRoles = new Set([roles.headAdmin, roles.developerAdmin]);
const allowedStatuses = new Set([
  'scheduled',
  'changed',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
]);

const normalizeText = (value) => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

function ensureScheduleManager(actor) {
  if (!scheduleManagerRoles.has(actor.role)) {
    throw new HttpError(403, 'Forbidden');
  }
}

function ensureActorCanAccessBranch(actor, branchId) {
  ensureScheduleManager(actor);

  if (actor.role === roles.branchManager && actor.branchId !== branchId) {
    throw new HttpError(403, 'Forbidden');
  }
}

function validateStatus(status) {
  if (!allowedStatuses.has(status)) {
    throw new HttpError(400, 'Invalid schedule status');
  }

  return status;
}

function parseDateTime(value, fieldName) {
  const normalized = normalizeText(value);
  if (!normalized) {
    throw new HttpError(400, `${fieldName} is required`);
  }

  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, `${fieldName} must be a valid date`);
  }

  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function parseOptionalDateTime(value, fieldName) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return parseDateTime(value, fieldName);
}

function publicSchedule(schedule) {
  return {
    id: schedule.id,
    projectId: schedule.projectId,
    scheduleItemTypeId: schedule.scheduleItemTypeId,
    branchId: schedule.branchId,
    startAt: schedule.startAt,
    endAt: schedule.endAt,
    status: schedule.status,
    memo: schedule.memo,
    createdBy: schedule.createdBy,
    updatedBy: schedule.updatedBy,
    createdAt: schedule.createdAt,
    updatedAt: schedule.updatedAt,
  };
}

function filterScopeForActor(actor, query) {
  ensureScheduleManager(actor);

  const filters = {
    projectId: normalizeText(query?.projectId),
    from: normalizeText(query?.from),
    to: normalizeText(query?.to),
    ...dateRangeForView(normalizeText(query?.view)),
  };
  const requestedBranchId = normalizeText(query?.branchId);

  if (unrestrictedRoles.has(actor.role)) {
    return {
      ...filters,
      branchId: requestedBranchId,
    };
  }

  if (requestedBranchId && requestedBranchId !== actor.branchId) {
    throw new HttpError(403, 'Forbidden');
  }

  return {
    ...filters,
    branchId: actor.branchId,
  };
}

function filterScopeForFieldStaff(query) {
  return {
    from: normalizeText(query?.from),
    to: normalizeText(query?.to),
    ...dateRangeForView(normalizeText(query?.view)),
  };
}

export function createSchedulesService({ repository, projectsRepository }) {
  async function getProjectForActor(actor, projectId) {
    const project = await projectsRepository.findProjectById(projectId);
    if (!project) {
      throw new HttpError(404, 'Project not found');
    }

    ensureActorCanAccessBranch(actor, project.branchId);
    return project;
  }

  return {
    async listSchedules(actor, query) {
      const schedules = await repository.listSchedules(filterScopeForActor(actor, query));
      return schedules.map(publicSchedule);
    },

    async listMySchedules(actor, query) {
      if (actor.role !== roles.fieldStaff) {
        throw new HttpError(403, 'Forbidden');
      }

      const schedules = await repository.listSchedulesForAssignee(
        actor.id,
        filterScopeForFieldStaff(query),
      );
      return schedules.map(publicSchedule);
    },

    async getSchedule(actor, scheduleId) {
      const schedule = await repository.findScheduleById(scheduleId);
      if (!schedule) {
        throw new HttpError(404, 'Schedule not found');
      }

      ensureActorCanAccessBranch(actor, schedule.branchId);
      return publicSchedule(schedule);
    },

    async createSchedule(actor, input) {
      ensureScheduleManager(actor);

      const projectId = normalizeText(input?.projectId);
      const scheduleItemTypeId = normalizeText(input?.scheduleItemTypeId);
      if (!projectId || !scheduleItemTypeId) {
        throw new HttpError(400, 'Project and schedule item type are required');
      }

      const project = await getProjectForActor(actor, projectId);
      const startAt = parseDateTime(input?.startAt, 'startAt');
      const endAt = parseOptionalDateTime(input?.endAt, 'endAt');
      const status = input?.status ? validateStatus(input.status) : 'scheduled';

      const schedule = await repository.createSchedule({
        projectId,
        scheduleItemTypeId,
        branchId: project.branchId,
        startAt,
        endAt,
        status,
        memo: normalizeText(input?.memo) ?? null,
        createdBy: actor.id,
      });

      return publicSchedule(schedule);
    },

    async updateSchedule(actor, scheduleId, input) {
      const existing = await repository.findScheduleById(scheduleId);
      if (!existing) {
        throw new HttpError(404, 'Schedule not found');
      }

      ensureActorCanAccessBranch(actor, existing.branchId);

      const projectId = input && Object.hasOwn(input, 'projectId')
        ? normalizeText(input.projectId)
        : existing.projectId;
      const scheduleItemTypeId = input && Object.hasOwn(input, 'scheduleItemTypeId')
        ? normalizeText(input.scheduleItemTypeId)
        : existing.scheduleItemTypeId;
      if (!projectId || !scheduleItemTypeId) {
        throw new HttpError(400, 'Project and schedule item type are required');
      }

      const project = await getProjectForActor(actor, projectId);
      const schedule = await repository.updateSchedule(scheduleId, {
        projectId,
        scheduleItemTypeId,
        branchId: project.branchId,
        startAt: input && Object.hasOwn(input, 'startAt')
          ? parseDateTime(input.startAt, 'startAt')
          : existing.startAt,
        endAt: input && Object.hasOwn(input, 'endAt')
          ? parseOptionalDateTime(input.endAt, 'endAt')
          : existing.endAt,
        status: input && Object.hasOwn(input, 'status')
          ? validateStatus(input.status)
          : existing.status,
        memo: input && Object.hasOwn(input, 'memo')
          ? normalizeText(input.memo) ?? null
          : existing.memo,
        updatedBy: actor.id,
      });

      return publicSchedule(schedule);
    },

    async updateScheduleStatus(actor, scheduleId, status) {
      const existing = await repository.findScheduleById(scheduleId);
      if (!existing) {
        throw new HttpError(404, 'Schedule not found');
      }

      ensureActorCanAccessBranch(actor, existing.branchId);

      const schedule = await repository.updateScheduleStatus(scheduleId, {
        status: validateStatus(status),
        updatedBy: actor.id,
      });

      return publicSchedule(schedule);
    },

    async cancelSchedule(actor, scheduleId) {
      return this.updateScheduleStatus(actor, scheduleId, 'cancelled');
    },
  };
}
