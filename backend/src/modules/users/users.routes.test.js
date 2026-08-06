import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { createApp } from '../../app.js';
import { roles } from '../auth/roles.js';
import { createUsersRouter } from './users.routes.js';
import { createUsersService } from './users.service.js';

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
      id: 'field-staff-1',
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

function createMemoryUsersRepository() {
  const users = new Map([
    [
      'branch-manager-1',
      {
        id: 'branch-manager-1',
        branchId: 'branch-1',
        role: roles.branchManager,
        name: 'Manager One',
        email: 'manager1@example.com',
        phone: null,
        passwordHash: 'hash',
        status: 'active',
      },
    ],
    [
      'field-staff-1',
      {
        id: 'field-staff-1',
        branchId: 'branch-1',
        role: roles.fieldStaff,
        name: 'Staff One',
        email: 'staff1@example.com',
        phone: null,
        passwordHash: 'hash',
        status: 'active',
      },
    ],
    [
      'field-staff-2',
      {
        id: 'field-staff-2',
        branchId: 'branch-2',
        role: roles.fieldStaff,
        name: 'Staff Two',
        email: 'staff2@example.com',
        phone: null,
        passwordHash: 'hash',
        status: 'active',
      },
    ],
  ]);

  return {
    async listUsers({ roles: allowedRoles, branchId } = {}) {
      return [...users.values()].filter((user) => {
        if (allowedRoles?.length && !allowedRoles.includes(user.role)) {
          return false;
        }

        if (branchId !== undefined && user.branchId !== branchId) {
          return false;
        }

        return true;
      });
    },

    async findUserById(userId) {
      return users.get(userId) ?? null;
    },

    async createUser(user) {
      const created = {
        id: `user-${users.size + 1}`,
        ...user,
      };
      users.set(created.id, created);
      return created;
    },

    async updateUser(userId, updates) {
      const user = users.get(userId);
      Object.assign(user, updates);
      return user;
    },

    async updateUserStatus(userId, status) {
      const user = users.get(userId);
      Object.assign(user, { status });
      return user;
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
  const usersService = createUsersService({
    repository: createMemoryUsersRepository(),
  });
  const usersRouter = createUsersRouter({
    authService: createAuthService(),
    usersService,
  });
  const app = createApp({ usersRouter });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  return `http://${address.address}:${address.port}`;
}

const authHeader = (token) => ({ authorization: `Bearer ${token}` });

test('head admins list only branch manager accounts', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/users`, {
    headers: authHeader('head-admin-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.users.map((user) => user.role), [roles.branchManager]);
});

test('branch managers list only field staff in their branch', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/users`, {
    headers: authHeader('branch-manager-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.users.map((user) => user.id), ['field-staff-1']);
});

test('head admins create branch manager accounts', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/users`, {
    method: 'POST',
    headers: {
      ...authHeader('head-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      role: roles.branchManager,
      branchId: 'branch-2',
      name: 'New Manager',
      email: 'new-manager@example.com',
      password: 'password123!',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.user.role, roles.branchManager);
  assert.equal(body.user.passwordHash, undefined);
});

test('head admins cannot create field staff accounts', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/users`, {
    method: 'POST',
    headers: {
      ...authHeader('head-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      role: roles.fieldStaff,
      branchId: 'branch-1',
      name: 'Blocked Staff',
      email: 'blocked@example.com',
      password: 'password123!',
    }),
  });

  assert.equal(response.status, 403);
});

test('branch managers create field staff only in their branch', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/users`, {
    method: 'POST',
    headers: {
      ...authHeader('branch-manager-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      role: roles.fieldStaff,
      branchId: 'branch-1',
      name: 'New Staff',
      email: 'new-staff@example.com',
      password: 'password123!',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.user.role, roles.fieldStaff);
  assert.equal(body.user.branchId, 'branch-1');
});

test('branch managers cannot manage another branch staff account', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/users/field-staff-2`, {
    headers: authHeader('branch-manager-token'),
  });

  assert.equal(response.status, 403);
});

test('field staff cannot manage users', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/users`, {
    headers: authHeader('field-staff-token'),
  });

  assert.equal(response.status, 403);
});

test('DELETE /api/v1/users/:userId deactivates users instead of deleting', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/users/field-staff-1`, {
    method: 'DELETE',
    headers: authHeader('branch-manager-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.user.status, 'inactive');
});
