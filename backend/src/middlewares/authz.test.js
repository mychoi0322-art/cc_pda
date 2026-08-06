import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import express from 'express';

import { createAuthenticate } from './authenticate.js';
import { requireRoles } from './authorize.js';
import { roles } from '../modules/auth/roles.js';
import { signAccessToken } from '../modules/auth/tokens.js';

const authConfig = {
  jwtAccessSecret: 'test_secret_that_is_long_enough_for_authz_tests',
  jwtAccessExpiresInSeconds: 900,
};
const tokenConfig = {
  secret: authConfig.jwtAccessSecret,
  expiresInSeconds: authConfig.jwtAccessExpiresInSeconds,
};

const users = new Map([
  [
    'head-admin',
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
    'field-staff',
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
  [
    'inactive-manager',
    {
      id: 'inactive-manager',
      branchId: 'branch-1',
      role: roles.branchManager,
      name: 'Inactive Manager',
      email: 'inactive@example.com',
      phone: null,
      status: 'inactive',
    },
  ],
]);

function createTestToken(userId) {
  const user = users.get(userId);

  return signAccessToken(
    {
      sub: user.id,
      role: user.role,
      branchId: user.branchId,
    },
    tokenConfig,
  );
}

function createTestApp() {
  const authService = {
    async authenticate(accessToken) {
      const claims = await import('../modules/auth/tokens.js').then(({ verifyAccessToken }) =>
        verifyAccessToken(accessToken, { secret: authConfig.jwtAccessSecret }),
      );
      const user = users.get(claims.sub);

      if (!user || user.status !== 'active') {
        const error = new Error('Invalid access token');
        error.statusCode = 401;
        throw error;
      }

      return user;
    },
  };
  const app = express();

  app.get(
    '/admin-only',
    createAuthenticate(authService),
    requireRoles([roles.headAdmin, roles.developerAdmin]),
    (req, res) => {
      res.json({ ok: true, role: req.user.role });
    },
  );

  app.use((err, req, res, next) => {
    res.status(err.statusCode ?? 500).json({
      status: 'error',
      message: err.message,
    });
  });

  return app;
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
  const app = createTestApp();

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  return `http://${address.address}:${address.port}`;
}

test('requireRoles allows an authenticated user with an allowed role', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/admin-only`, {
    headers: { authorization: `Bearer ${createTestToken('head-admin')}` },
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.role, roles.headAdmin);
});

test('requireRoles rejects an authenticated user without an allowed role', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/admin-only`, {
    headers: { authorization: `Bearer ${createTestToken('field-staff')}` },
  });
  const body = await response.json();

  assert.equal(response.status, 403);
  assert.equal(body.status, 'error');
  assert.equal(body.message, 'Forbidden');
});

test('authenticate rejects inactive users before role checks', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/admin-only`, {
    headers: { authorization: `Bearer ${createTestToken('inactive-manager')}` },
  });
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.status, 'error');
  assert.equal(body.message, 'Invalid access token');
});

test('authenticate rejects missing Bearer tokens', async () => {
  const baseUrl = await startServer();
  const response = await fetch(`${baseUrl}/admin-only`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.status, 'error');
  assert.equal(body.message, 'Authentication required');
});
