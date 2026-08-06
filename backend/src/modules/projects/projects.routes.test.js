import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { createApp } from '../../app.js';
import { roles } from '../auth/roles.js';
import { createProjectsRouter } from './projects.routes.js';
import { createProjectsService } from './projects.service.js';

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
    [
      'project-1',
      {
        id: 'project-1',
        constructionTypeId: 'type-1',
        branchId: 'branch-1',
        storeName: 'Seoul Store',
        address: 'Seoul address',
        siteManagerName: 'Kim',
        siteManagerPhone: '010-0000-0001',
        memo: 'Initial memo',
        status: 'active',
        createdBy: 'head-admin',
      },
    ],
    [
      'project-2',
      {
        id: 'project-2',
        constructionTypeId: 'type-1',
        branchId: 'branch-2',
        storeName: 'Busan Store',
        address: 'Busan address',
        siteManagerName: 'Lee',
        siteManagerPhone: '010-0000-0002',
        memo: null,
        status: 'active',
        createdBy: 'head-admin',
      },
    ],
  ]);

  return {
    async listProjects({ branchId } = {}) {
      return [...projects.values()].filter((project) => {
        if (branchId && project.branchId !== branchId) {
          return false;
        }

        return true;
      });
    },

    async findProjectById(projectId) {
      return projects.get(projectId) ?? null;
    },

    async createProject(project) {
      const created = {
        id: `project-${projects.size + 1}`,
        ...project,
      };
      projects.set(created.id, created);
      return created;
    },

    async updateProject(projectId, updates) {
      const project = projects.get(projectId);
      Object.assign(project, updates);
      return project;
    },

    async updateProjectStatus(projectId, status) {
      const project = projects.get(projectId);
      Object.assign(project, { status });
      return project;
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
  const projectsService = createProjectsService({
    repository: createMemoryProjectsRepository(),
  });
  const projectsRouter = createProjectsRouter({
    authService: createAuthService(),
    projectsService,
  });
  const app = createApp({ projectsRouter });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  return `http://${address.address}:${address.port}`;
}

const authHeader = (token) => ({ authorization: `Bearer ${token}` });

test('head admins list all projects', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/projects`, {
    headers: authHeader('head-admin-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.projects.length, 2);
});

test('branch managers list only projects in their branch', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/projects`, {
    headers: authHeader('branch-manager-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.projects.map((project) => project.id), ['project-1']);
});

test('branch managers create projects only in their branch', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/projects`, {
    method: 'POST',
    headers: {
      ...authHeader('branch-manager-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      branchId: 'branch-1',
      constructionTypeId: 'type-1',
      storeName: 'New Seoul Store',
      address: 'New address',
      siteManagerName: 'Park',
      siteManagerPhone: '010-0000-0003',
      memo: 'New memo',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.project.branchId, 'branch-1');
  assert.equal(body.project.storeName, 'New Seoul Store');
  assert.equal(body.project.createdBy, 'branch-manager');
});

test('branch managers cannot create projects for another branch', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/projects`, {
    method: 'POST',
    headers: {
      ...authHeader('branch-manager-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      branchId: 'branch-2',
      constructionTypeId: 'type-1',
      storeName: 'Blocked Store',
      address: 'Blocked address',
    }),
  });

  assert.equal(response.status, 403);
});

test('branch managers cannot read another branch project', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/projects/project-2`, {
    headers: authHeader('branch-manager-token'),
  });

  assert.equal(response.status, 403);
});

test('head admins update project details and status', async () => {
  const baseUrl = await startServer();
  const updateResponse = await fetch(`${baseUrl}/api/v1/projects/project-1`, {
    method: 'PATCH',
    headers: {
      ...authHeader('head-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      storeName: 'Updated Store',
      address: 'Updated address',
      siteManagerName: 'Choi',
      siteManagerPhone: '010-0000-0004',
      memo: 'Updated memo',
      status: 'completed',
    }),
  });
  const updateBody = await updateResponse.json();

  assert.equal(updateResponse.status, 200);
  assert.equal(updateBody.project.storeName, 'Updated Store');
  assert.equal(updateBody.project.status, 'completed');

  const statusResponse = await fetch(`${baseUrl}/api/v1/projects/project-1/status`, {
    method: 'PATCH',
    headers: {
      ...authHeader('head-admin-token'),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ status: 'active' }),
  });
  const statusBody = await statusResponse.json();

  assert.equal(statusResponse.status, 200);
  assert.equal(statusBody.project.status, 'active');
});

test('DELETE /api/v1/projects/:projectId marks projects cancelled', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/projects/project-1`, {
    method: 'DELETE',
    headers: authHeader('head-admin-token'),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.project.status, 'cancelled');
});

test('field staff cannot manage projects', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/api/v1/projects`, {
    headers: authHeader('field-staff-token'),
  });

  assert.equal(response.status, 403);
});
