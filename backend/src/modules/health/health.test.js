import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { createApp } from '../../app.js';

let server;
let baseUrl;

before(async () => {
  const app = createApp();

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

test('GET /api/v1/health returns service status', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'cc-pda-api');
  assert.equal(body.version, '0.1.0');
  assert.equal(typeof body.uptime, 'number');
  assert.match(body.timestamp, /^\d{4}-\d{2}-\d{2}T/);
});
