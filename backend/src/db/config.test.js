import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createEnv } from '../config/env.js';
import { createMysqlConfig } from './config.js';

test('createEnv returns safe local DB defaults without real credentials', () => {
  const appEnv = createEnv({});

  assert.equal(appEnv.db.host, '127.0.0.1');
  assert.equal(appEnv.db.port, 3306);
  assert.equal(appEnv.db.name, 'cc_pda');
  assert.equal(appEnv.db.user, 'cc_pda_app');
  assert.equal(appEnv.db.password, '');
  assert.equal(appEnv.db.connectionLimit, 10);
  assert.equal(appEnv.db.ssl, false);
});

test('createMysqlConfig maps environment values to mysql2 pool options', () => {
  const appEnv = createEnv({
    DB_HOST: '10.0.0.10',
    DB_PORT: '3307',
    DB_NAME: 'cc_pda_test',
    DB_USER: 'cc_pda_app_test',
    DB_PASSWORD: 'placeholder',
    DB_CONNECTION_LIMIT: '3',
    DB_SSL: 'true',
  });

  const config = createMysqlConfig(appEnv.db);

  assert.equal(config.host, '10.0.0.10');
  assert.equal(config.port, 3307);
  assert.equal(config.database, 'cc_pda_test');
  assert.equal(config.user, 'cc_pda_app_test');
  assert.equal(config.password, 'placeholder');
  assert.equal(config.connectionLimit, 3);
  assert.equal(config.namedPlaceholders, true);
  assert.deepEqual(config.ssl, {});
});
