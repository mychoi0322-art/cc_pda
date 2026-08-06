import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { createApp } from '../../app.js';
import { roles } from '../auth/roles.js';
import { createScheduleAssignmentsService } from './schedule-assignments.service.js';
import { createSchedulesRouter } from './schedules.routes.js';
import { createSchedulesService } from './schedules.service.js';

const usersByToken = new Map([
  [
    'head-admin-token',
    {
      id: 'head-admin',
      branchId: null,
      role: roles.headAdmin,
      name: 'Head Admin',
      email: 'head@example.com',
      phone: null,
      status: 'active',
    },
  ],
  [
    'branch-manager-token',
    {
      id: 'branch-manager',
      branchId: 'branch-1',
      role: roles.branchManager,
      name: 'Branch Manager',
      email: 'manager@example.com',
      phone: null,
      status: 'active',
    },
  ],
  [
    'field-staff-token',
    {
      id: 'field-staff',
      branchId: 'branch-1',
      role: roles.fieldStaff,
      name: 'Field Staff',
      email: 'field@example.com',
      phone: null,
      status: 'active',
    },
  ],
]);

function createAuthService() {
  return {
    async authenticate(token) {
      const user = usersByToken.get(token);
      if (!user || user.status !== 'active') {
        const error = new Error('Invalid access token');
        error.statusCode = 401;
        throw error;
      }

      return user;
    },
  };
}

function createMemoryProjectsRepository() {
  const projects = new Map([
    ['project-1', { id: 'project-1', branchId: 'branch-1' }],
    ['project-2', { id: 'project-2', branchId: 'branch-2' }],
  ]);

  return {
    async findProjectById(projectId) {
      return projects.get(projectId) ?? null;
    },
  };
}

function createMemoryUsersRepository() {
  const users = new Map([
    [
      'field-staff',
      {
        id: 'field-staff',
        branchId: 'branch-1',
        role: roles.fieldStaff,
        status: 'active',
      },
    ],
    [
      'other-field-staff',
      {
        id: 'other-field-staff',
        branchId: 'branch-2',
        role: roles.fieldStaff,
        status: 'active',
      },
    ],
  ]);

  return {
    async findUserById(userId) {
      return users.get(userId) ?? null;
    },
  };
}

function createMemorySchedulesRepository() {
  const schedules = new Map([
    [
      'schedule-1',
      {
        id: 'schedule-1',
        projectId: 'project-1',
        scheduleItemTypeId: 'item-1',
        branchId: 'branch-1',
        startAt: '2026-08-06 09:00:00',
        endAt: '2026-08-06 10:00:00',
        status: 'scheduled',
        memo: 'Survey',
        createdBy: 'head-admin',
        updatedBy: null,
      },
    ],
    [
      'schedule-2',
      {
        id: 'schedule-2',
        projectId: 'project-2',
        scheduleItemTypeId: 'item-1',
        branchId: 'branch-2',
        startAt: '2026-08-08 09:00:00',
        endAt: null,
        status: 'scheduled',
        memo: null,
        createdBy: 'head-admin',
        updatedBy: null,
      },
    ],
  ]);
  let lastFilters;

  return {
    getLastFilters() {
      return lastFilters;
    },

    async listSchedules(filters = {}) {
      lastFilters = filters;
      return [...schedules.values()].filter((schedule) => {
        if (filters.branchId && schedule.branchId !== filters.branchId) {
          return false;
        }

        if (filters.projectId && schedule.projectId !== filters.projectId) {
          return false;
        }

        return true;
      });
    },

    async listSchedulesForAssignee(userId, filters = {}) {
      lastFilters = { ...filters, assigneeUserId: userId };
      if (userId !== 'field-staff') {
        return [];
      }

      return [schedules.get('schedule-1')];
    },

    async findScheduleById(scheduleId) {
      return schedules.get(scheduleId) ?? null;
    },

    async createSchedule(schedule) {
      const created = {
        id: `schedule-${schedules.size + 1}`,
        updatedBy: null,
        ...schedule,
      };
      schedules.set(created.id, created);
      return created;
    },

    async updateSchedule(scheduleId, updates) {
      const schedule = schedules.get(scheduleId);
      Object.assign(schedule, updates);
      return schedule;
    },

    async updateScheduleStatus(scheduleId, { status, updatedBy }) {
      const schedule = schedules.get(scheduleId);
      Object.assign(schedule, { status, updatedBy });
      return schedule;
    },
  };
}

function createMemoryScheduleAssignmentsRepository() {
  const assignees = new Map([
    [
      'schedule-1:field-staff',
      {
        id: 'assignee-1',
        scheduleId: 'schedule-1',
        userId: 'field-staff',
        assignedBy: 'branch-manager',
      },
    ],
  ]);
  const confirmations = new Map();

  return {
    async listAssignees(scheduleId) {
      return [...assignees.values()].filter((assignee) => assignee.scheduleId === scheduleId);
    },

    async findAssignee(scheduleId, userId) {
      return assignees.get(`${scheduleId}:${userId}`) ?? null;
    },

    async createAssignee({ scheduleId, userId, assignedBy }) {
      const assignee = {
        id: `assignee-${assignees.size + 1}`,
        scheduleId,
        userId,
        assignedBy,
      };
      assignees.set(`${scheduleId}:${userId}`, assignee);
      return assignee;
    },

    async removeAssignee(scheduleId, userId) {
      assignees.delete(`${scheduleId}:${userId}`);
    },

    async findConfirmation(scheduleId, userId) {
      return confirmations.get(`${scheduleId}:${userId}`) ?? null;
    },

    async createConfirmation({ scheduleId, userId }) {
      const confirmation = {
        id: `confirmation-${confirmations.size + 1}`,
        scheduleId,
        userId,
        confirmedAt: new Date('2026-08-06T00:00:00.000Z'),
      };
      confirmations.set(`${scheduleId}:${userId}`, confirmation);
      return confirmation;
    },
  };
}

let server;

afterEach(async () => {
  if (!server) {
    return;
  }

  await new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) {
        reject(err);
        return;
      }

      resolve();
    });
  });
  server = undefined;
});

async function startServer() {
  const schedulesRepository = createMemorySchedulesRepository();
  const projectsRepository = createMemoryProjectsRepository();
  const scheduleAssignmentsRepository = createMemoryScheduleAssignmentsRepository();
  const schedulesService = createSchedulesService({
    repository: schedulesRepository,
    projectsRepository,
  });
  const scheduleAssignmentsService = createScheduleAssignmentsService({
    repository: scheduleAssignmentsRepository,
    schedulesRepository,
    usersRepository: createMemoryUsersRepository(),
  });
  const schedulesRouter = createSchedulesRouter({
    authService: createAuthService(),
    schedulesService,
    scheduleAssignmentsService,
  });
  const app = createApp({ schedulesRouter });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  return {
    baseUrl: `http://${address.address}:${address.port}`,
    repository: schedulesRepository,
  };
}

const authHeader = (token) => ({ authorization: `Bearer ${token}` });

test('head admins list all schedules and can use view filters', async () => {
  const { baseUrl, repository } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules?view=month`, {
    headers: authHeader('head-admin-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.schedules.length, 2);
  assert.match(repository.getLastFilters().from, /^\d{4}-\d{2}-01$/);
});

test('branch managers list only schedules in their branch', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules`, {
    headers: authHeader('branch-manager-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.schedules.map((schedule) => schedule.id), ['schedule-1']);
});

test('branch managers create schedules only under projects in their branch', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules`, {
    method: 'POST',
    headers: {
      ...authHeader('branch-manager-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      projectId: 'project-1',
      scheduleItemTypeId: 'item-1',
      startAt: '2026-08-06T09:00:00.000Z',
      endAt: '2026-08-06T10:00:00.000Z',
      memo: 'New schedule',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.schedule.branchId, 'branch-1');
  assert.equal(body.schedule.status, 'scheduled');
  assert.equal(body.schedule.createdBy, 'branch-manager');
});

test('branch managers cannot create schedules under another branch project', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules`, {
    method: 'POST',
    headers: {
      ...authHeader('branch-manager-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      projectId: 'project-2',
      scheduleItemTypeId: 'item-1',
      startAt: '2026-08-06T09:00:00.000Z',
    }),
  });

  assert.equal(response.status, 403);
});

test('head admins update schedule details and status', async () => {
  const { baseUrl } = await startServer();
  const updateResponse = await fetch(`${baseUrl}/api/v1/schedules/schedule-1`, {
    method: 'PATCH',
    headers: {
      ...authHeader('head-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      startAt: '2026-08-07T09:00:00.000Z',
      endAt: '2026-08-07T11:00:00.000Z',
      status: 'changed',
      memo: 'Changed schedule',
    }),
  });
  const updateBody = await updateResponse.json();

  assert.equal(updateResponse.status, 200);
  assert.equal(updateBody.schedule.status, 'changed');
  assert.equal(updateBody.schedule.memo, 'Changed schedule');

  const statusResponse = await fetch(`${baseUrl}/api/v1/schedules/schedule-1/status`, {
    method: 'PATCH',
    headers: {
      ...authHeader('head-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ status: 'completed' }),
  });
  const statusBody = await statusResponse.json();

  assert.equal(statusResponse.status, 200);
  assert.equal(statusBody.schedule.status, 'completed');
});

test('branch managers cannot read another branch schedule', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/schedule-2`, {
    headers: authHeader('branch-manager-token'),
  });

  assert.equal(response.status, 403);
});

test('DELETE /api/v1/schedules/:scheduleId marks schedules cancelled', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/schedule-1`, {
    method: 'DELETE',
    headers: authHeader('head-admin-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.schedule.status, 'cancelled');
});

test('field staff cannot manage schedules in this step', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules`, {
    headers: authHeader('field-staff-token'),
  });

  assert.equal(response.status, 403);
});

test('assigned field staff can list their own schedules', async () => {
  const { baseUrl, repository } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/my?view=week`, {
    headers: authHeader('field-staff-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.schedules.map((schedule) => schedule.id), ['schedule-1']);
  assert.equal(repository.getLastFilters().assigneeUserId, 'field-staff');
});

test('admins cannot use field staff schedule list endpoint', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/my`, {
    headers: authHeader('head-admin-token'),
  });

  assert.equal(response.status, 403);
});

test('branch managers assign field staff in their branch to schedules', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/schedule-1/assignees`, {
    method: 'POST',
    headers: {
      ...authHeader('branch-manager-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ userId: 'field-staff' }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.assignee.scheduleId, 'schedule-1');
  assert.equal(body.assignee.userId, 'field-staff');
});

test('branch managers cannot assign staff from another branch', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/schedule-1/assignees`, {
    method: 'POST',
    headers: {
      ...authHeader('branch-manager-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ userId: 'other-field-staff' }),
  });

  assert.equal(response.status, 403);
});

test('branch managers remove assignees from schedules in their branch', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/schedule-1/assignees/field-staff`, {
    method: 'DELETE',
    headers: authHeader('branch-manager-token'),
  });

  assert.equal(response.status, 204);
});

test('assigned field staff can confirm their own schedule', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/schedule-1/confirm`, {
    method: 'POST',
    headers: authHeader('field-staff-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.confirmation.scheduleId, 'schedule-1');
  assert.equal(body.confirmation.userId, 'field-staff');
});

test('field staff cannot confirm schedules they are not assigned to', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/schedule-2/confirm`, {
    method: 'POST',
    headers: authHeader('field-staff-token'),
  });

  assert.equal(response.status, 403);
});

test('admins cannot use field staff confirmation endpoint', async () => {
  const { baseUrl } = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/schedules/schedule-1/confirm`, {
    method: 'POST',
    headers: authHeader('head-admin-token'),
  });

  assert.equal(response.status, 403);
});
