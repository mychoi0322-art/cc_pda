import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { createApp } from '../../app.js';
import { createBranchesRouter } from './branches.routes.js';
import { createBranchesService } from './branches.service.js';
import { roles } from '../auth/roles.js';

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
    'inactive-admin-token',
    {
      id: 'inactive-admin',
      branchId: null,
      role: roles.headAdmin,
      name: 'Inactive Admin',
      email: 'inactive@example.com',
      phone: null,
      status: 'inactive',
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

function createMemoryBranchesRepository() {
  const branches = new Map([
    [
      'branch-1',
      {
        id: 'branch-1',
        name: 'Seoul',
        region: 'Seoul',
        status: 'active',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ],
  ]);

  return {
    async listBranches() {
      return [...branches.values()].sort((a, b) => a.name.localeCompare(b.name));
    },

    async findBranchById(branchId) {
      return branches.get(branchId) ?? null;
    },

    async createBranch({ name, region }) {
      const branch = {
        id: `branch-${branches.size + 1}`,
        name,
        region,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      branches.set(branch.id, branch);
      return branch;
    },

    async updateBranch(branchId, updates) {
      const branch = branches.get(branchId);
      Object.assign(branch, updates, { updatedAt: new Date() });
      return branch;
    },

    async updateBranchStatus(branchId, status) {
      const branch = branches.get(branchId);
      Object.assign(branch, { status, updatedAt: new Date() });
      return branch;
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
  const branchesService = createBranchesService({
    repository: createMemoryBranchesRepository(),
  });
  const branchesRouter = createBranchesRouter({
    authService: createAuthService(),
    branchesService,
  });
  const app = createApp({ branchesRouter });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  return `http://${address.address}:${address.port}`;
}

const authHeader = (token) => ({ authorization: `Bearer ${token}` });

test('GET /api/v1/branches allows head admins', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/branches`, {
    headers: authHeader('head-admin-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.branches.length, 1);
  assert.equal(body.branches[0].name, 'Seoul');
});

test('POST /api/v1/branches allows developer admins to create branches', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/branches`, {
    method: 'POST',
    headers: {
      ...authHeader('developer-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ name: 'Busan', region: 'Busan' }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.branch.name, 'Busan');
  assert.equal(body.branch.status, 'active');
});

test('PATCH /api/v1/branches/:branchId updates branch details', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/branches/branch-1`, {
    method: 'PATCH',
    headers: {
      ...authHeader('head-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ name: 'Seoul North', region: 'Capital' }),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.branch.name, 'Seoul North');
  assert.equal(body.branch.region, 'Capital');
});

test('PATCH /api/v1/branches/:branchId/status inactivates branches', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/branches/branch-1/status`, {
    method: 'PATCH',
    headers: {
      ...authHeader('head-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ status: 'inactive' }),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.branch.status, 'inactive');
});

test('branch managers cannot manage branches', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/branches`, {
    headers: authHeader('branch-manager-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 403);
  assert.equal(body.status, 'error');
});

test('inactive admins cannot manage branches', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/branches`, {
    headers: authHeader('inactive-admin-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.status, 'error');
});
