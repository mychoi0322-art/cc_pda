import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';

import { createApp } from '../../app.js';
import { createAuthRouter } from './auth.routes.js';
import { createAuthService } from './auth.service.js';

const authConfig = {
  jwtAccessSecret: 'test_secret_that_is_long_enough_for_unit_tests',
  jwtAccessExpiresInSeconds: 900,
  refreshTokenExpiresInDays: 14,
};

function createMemoryRepository({ passwordHash }) {
  const users = new Map([
    [
      'admin@example.com',
      {
        id: 'user-1',
        branchId: null,
        role: 'head_admin',
        name: 'Admin',
        email: 'admin@example.com',
        phone: null,
        passwordHash,
        status: 'active',
      },
    ],
  ]);
  const refreshTokens = new Map();

  return {
    async findUserByEmail(email) {
      return users.get(email) ?? null;
    },
    async findUserById(userId) {
      return [...users.values()].find((user) => user.id === userId) ?? null;
    },
    async updateLastLogin() {},
    async createRefreshToken(token) {
      refreshTokens.set(token.tokenHash, {
        ...token,
        id: `refresh-${refreshTokens.size + 1}`,
        revokedAt: null,
      });
    },
    async findRefreshTokenByHash(tokenHash) {
      return refreshTokens.get(tokenHash) ?? null;
    },
    async revokeRefreshToken(tokenHash) {
      const token = refreshTokens.get(tokenHash);
      if (token) {
        token.revokedAt = new Date();
      }
    },
  };
}

let server;
let baseUrl;

before(async () => {
  const passwordHash = await bcrypt.hash('password123!', 10);
  const repository = createMemoryRepository({ passwordHash });
  const authService = createAuthService({ repository, authConfig });
  const app = createApp({ authRouter: createAuthRouter({ authService }) });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://${address.address}:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) {
        reject(err);
        return;
      }

      resolve();
    });
  });
});

test('POST /api/v1/auth/login issues access and refresh tokens', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@example.com',
      password: 'password123!',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.tokenType, 'Bearer');
  assert.equal(body.expiresIn, 900);
  assert.equal(typeof body.accessToken, 'string');
  assert.equal(typeof body.refreshToken, 'string');
  assert.equal(body.user.email, 'admin@example.com');
  assert.equal(body.user.role, 'head_admin');
  assert.equal(body.user.passwordHash, undefined);
});

test('GET /api/v1/auth/me requires a valid Bearer token', async () => {
  const loginResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@example.com',
      password: 'password123!',
    }),
  });
  const loginBody = await loginResponse.json();

  const response = await fetch(`${baseUrl}/api/v1/auth/me`, {
    headers: { authorization: `Bearer ${loginBody.accessToken}` },
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.user.id, 'user-1');
  assert.equal(body.user.email, 'admin@example.com');
});

test('POST /api/v1/auth/refresh rotates refresh tokens', async () => {
  const loginResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@example.com',
      password: 'password123!',
    }),
  });
  const loginBody = await loginResponse.json();

  const response = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken: loginBody.refreshToken }),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(typeof body.accessToken, 'string');
  assert.equal(typeof body.refreshToken, 'string');
  assert.notEqual(body.refreshToken, loginBody.refreshToken);
});

test('POST /api/v1/auth/login rejects invalid credentials', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@example.com',
      password: 'wrong-password',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.status, 'error');
});
