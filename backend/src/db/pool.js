import mysql from 'mysql2/promise';

import { mysqlConfig } from './config.js';

let pool;

export function createPool(config = mysqlConfig) {
  return mysql.createPool(config);
}

export function getPool() {
  if (!pool) {
    pool = createPool();
  }

  return pool;
}

export async function closePool() {
  if (!pool) {
    return;
  }

  await pool.end();
  pool = undefined;
}
