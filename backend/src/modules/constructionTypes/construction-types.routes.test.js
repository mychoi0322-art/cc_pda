import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { createApp } from '../../app.js';
import { roles } from '../auth/roles.js';
import { createConstructionTypesRouter } from './construction-types.routes.js';
import { createConstructionTypesService } from './construction-types.service.js';

const usersByToken = new Map([
  [
    'developer-admin-token',
    {
      id: 'developer-admin',
      branchId: null,
      role: roles.developerAdmin,
      name: 'Developer Admin',
      email: 'dev@example.com',
      phone: null,
      status: 'active',
    },
  ],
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

function createMemoryConstructionTypesRepository() {
  const constructionTypes = new Map([
    [
      'type-1',
      {
        id: 'type-1',
        name: 'Starbucks Construction',
        description: 'Store build schedule',
        isActive: true,
        sortOrder: 10,
      },
    ],
  ]);
  const scheduleItemTypes = new Map([
    [
      'item-1',
      {
        id: 'item-1',
        constructionTypeId: 'type-1',
        name: 'Site Survey',
        color: '#0f766e',
        defaultDurationMinutes: 60,
        isRange: false,
        isActive: true,
        sortOrder: 10,
      },
    ],
  ]);

  return {
    async listConstructionTypes() {
      return [...constructionTypes.values()];
    },

    async findConstructionTypeById(typeId) {
      return constructionTypes.get(typeId) ?? null;
    },

    async createConstructionType(input) {
      const constructionType = {
        id: `type-${constructionTypes.size + 1}`,
        isActive: true,
        ...input,
      };
      constructionTypes.set(constructionType.id, constructionType);
      return constructionType;
    },

    async updateConstructionType(typeId, updates) {
      const constructionType = constructionTypes.get(typeId);
      Object.assign(constructionType, updates);
      return constructionType;
    },

    async updateConstructionTypeActive(typeId, isActive) {
      const constructionType = constructionTypes.get(typeId);
      Object.assign(constructionType, { isActive });
      return constructionType;
    },

    async listScheduleItemTypes(constructionTypeId) {
      return [...scheduleItemTypes.values()].filter(
        (itemType) => itemType.constructionTypeId === constructionTypeId,
      );
    },

    async findScheduleItemTypeById(itemTypeId) {
      return scheduleItemTypes.get(itemTypeId) ?? null;
    },

    async createScheduleItemType(input) {
      const scheduleItemType = {
        id: `item-${scheduleItemTypes.size + 1}`,
        isActive: true,
        ...input,
      };
      scheduleItemTypes.set(scheduleItemType.id, scheduleItemType);
      return scheduleItemType;
    },

    async updateScheduleItemType(itemTypeId, updates) {
      const scheduleItemType = scheduleItemTypes.get(itemTypeId);
      Object.assign(scheduleItemType, updates);
      return scheduleItemType;
    },

    async updateScheduleItemTypeActive(itemTypeId, isActive) {
      const scheduleItemType = scheduleItemTypes.get(itemTypeId);
      Object.assign(scheduleItemType, { isActive });
      return scheduleItemType;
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
  const constructionTypesService = createConstructionTypesService({
    repository: createMemoryConstructionTypesRepository(),
  });
  const constructionTypesRouter = createConstructionTypesRouter({
    authService: createAuthService(),
    constructionTypesService,
  });
  const app = createApp({ constructionTypesRouter });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  return `http://${address.address}:${address.port}`;
}

const authHeader = (token) => ({ authorization: `Bearer ${token}` });

test('developer admins list construction types', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/construction-types`, {
    headers: authHeader('developer-admin-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.constructionTypes.length, 1);
  assert.equal(body.constructionTypes[0].name, 'Starbucks Construction');
});

test('head admins cannot manage construction types', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/construction-types`, {
    headers: authHeader('head-admin-token'),
  });

  assert.equal(response.status, 403);
});

test('developer admins create construction types', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/construction-types`, {
    method: 'POST',
    headers: {
      ...authHeader('developer-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Maintenance',
      description: 'Repair schedules',
      sortOrder: 20,
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.constructionType.name, 'Maintenance');
  assert.equal(body.constructionType.isActive, true);
});

test('developer admins update and deactivate construction types separately', async () => {
  const baseUrl = await startServer();
  const updateResponse = await fetch(`${baseUrl}/api/v1/construction-types/type-1`, {
    method: 'PATCH',
    headers: {
      ...authHeader('developer-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ name: 'Starbucks Remodel', sortOrder: 5 }),
  });
  const updateBody = await updateResponse.json();

  assert.equal(updateResponse.status, 200);
  assert.equal(updateBody.constructionType.name, 'Starbucks Remodel');
  assert.equal(updateBody.constructionType.sortOrder, 5);

  const statusResponse = await fetch(`${baseUrl}/api/v1/construction-types/type-1/status`, {
    method: 'PATCH',
    headers: {
      ...authHeader('developer-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ isActive: false }),
  });
  const statusBody = await statusResponse.json();

  assert.equal(statusResponse.status, 200);
  assert.equal(statusBody.constructionType.isActive, false);
});

test('developer admins list and create schedule item types under construction types', async () => {
  const baseUrl = await startServer();
  const listResponse = await fetch(`${baseUrl}/api/v1/construction-types/type-1/item-types`, {
    headers: authHeader('developer-admin-token'),
  });
  const listBody = await listResponse.json();

  assert.equal(listResponse.status, 200);
  assert.equal(listBody.scheduleItemTypes.length, 1);

  const createResponse = await fetch(`${baseUrl}/api/v1/construction-types/type-1/item-types`, {
    method: 'POST',
    headers: {
      ...authHeader('developer-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Kickoff Meeting',
      color: '#2563eb',
      defaultDurationMinutes: 90,
      isRange: false,
      sortOrder: 20,
    }),
  });
  const createBody = await createResponse.json();

  assert.equal(createResponse.status, 201);
  assert.equal(createBody.scheduleItemType.name, 'Kickoff Meeting');
  assert.equal(createBody.scheduleItemType.constructionTypeId, 'type-1');
});

test('developer admins update and deactivate schedule item types separately', async () => {
  const baseUrl = await startServer();
  const updateResponse = await fetch(`${baseUrl}/api/v1/schedule-item-types/item-1`, {
    method: 'PATCH',
    headers: {
      ...authHeader('developer-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Site Walk',
      defaultDurationMinutes: 120,
      isRange: true,
    }),
  });
  const updateBody = await updateResponse.json();

  assert.equal(updateResponse.status, 200);
  assert.equal(updateBody.scheduleItemType.name, 'Site Walk');
  assert.equal(updateBody.scheduleItemType.defaultDurationMinutes, 120);
  assert.equal(updateBody.scheduleItemType.isRange, true);

  const statusResponse = await fetch(`${baseUrl}/api/v1/schedule-item-types/item-1/status`, {
    method: 'PATCH',
    headers: {
      ...authHeader('developer-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ isActive: false }),
  });
  const statusBody = await statusResponse.json();

  assert.equal(statusResponse.status, 200);
  assert.equal(statusBody.scheduleItemType.isActive, false);
});
