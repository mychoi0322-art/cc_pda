import { HttpError } from '../../utils/http-error.js';
import { roles } from '../auth/roles.js';

const scheduleAssignerRoles = new Set([roles.headAdmin, roles.developerAdmin, roles.branchManager]);

function publicAssignee(assignee) {
  return {
    id: assignee.id,
    scheduleId: assignee.scheduleId,
    userId: assignee.userId,
    assignedBy: assignee.assignedBy,
    createdAt: assignee.createdAt,
  };
}

function publicConfirmation(confirmation) {
  return {
    id: confirmation.id,
    scheduleId: confirmation.scheduleId,
    userId: confirmation.userId,
    confirmedAt: confirmation.confirmedAt,
    createdAt: confirmation.createdAt,
  };
}

function ensureActorCanAccessSchedule(actor, schedule) {
  if (!scheduleAssignerRoles.has(actor.role)) {
    throw new HttpError(403, 'Forbidden');
  }

  if (actor.role === roles.branchManager && actor.branchId !== schedule.branchId) {
    throw new HttpError(403, 'Forbidden');
  }
}

function ensureStaffCanConfirm(actor, schedule) {
  if (actor.role !== roles.fieldStaff) {
    throw new HttpError(403, 'Forbidden');
  }

  if (actor.branchId !== schedule.branchId) {
    throw new HttpError(403, 'Forbidden');
  }
}

export function createScheduleAssignmentsService({
  repository,
  schedulesRepository,
  usersRepository,
}) {
  async function getSchedule(scheduleId) {
    const schedule = await schedulesRepository.findScheduleById(scheduleId);
    if (!schedule) {
      throw new HttpError(404, 'Schedule not found');
    }

    return schedule;
  }

  async function getFieldStaff(userId) {
    const user = await usersRepository.findUserById(userId);
    if (!user || user.role !== roles.fieldStaff || user.status !== 'active') {
      throw new HttpError(400, 'Active field staff user is required');
    }

    return user;
  }

  return {
    async listAssignees(actor, scheduleId) {
      const schedule = await getSchedule(scheduleId);
      ensureActorCanAccessSchedule(actor, schedule);

      const assignees = await repository.listAssignees(scheduleId);
      return assignees.map(publicAssignee);
    },

    async addAssignee(actor, scheduleId, userId) {
      const schedule = await getSchedule(scheduleId);
      ensureActorCanAccessSchedule(actor, schedule);

      const user = await getFieldStaff(userId);
      if (user.branchId !== schedule.branchId) {
        throw new HttpError(403, 'Field staff must belong to the schedule branch');
      }

      const existing = await repository.findAssignee(scheduleId, userId);
      if (existing) {
        return publicAssignee(existing);
      }

      const assignee = await repository.createAssignee({
        scheduleId,
        userId,
        assignedBy: actor.id,
      });
      return publicAssignee(assignee);
    },

    async removeAssignee(actor, scheduleId, userId) {
      const schedule = await getSchedule(scheduleId);
      ensureActorCanAccessSchedule(actor, schedule);

      await repository.removeAssignee(scheduleId, userId);
    },

    async confirmSchedule(actor, scheduleId) {
      const schedule = await getSchedule(scheduleId);
      ensureStaffCanConfirm(actor, schedule);

      const assignee = await repository.findAssignee(scheduleId, actor.id);
      if (!assignee) {
        throw new HttpError(403, 'Only assigned field staff can confirm this schedule');
      }

      const existing = await repository.findConfirmation(scheduleId, actor.id);
      if (existing) {
        return publicConfirmation(existing);
      }

      const confirmation = await repository.createConfirmation({
        scheduleId,
        userId: actor.id,
      });
      return publicConfirmation(confirmation);
    },
  };
}
