import { env } from '../config/env.js';

export function createMysqlConfig(dbEnv = env.db) {
  return {
    host: dbEnv.host,
    port: dbEnv.port,
    database: dbEnv.name,
    user: dbEnv.user,
    password: dbEnv.password,
    waitForConnections: true,
    connectionLimit: dbEnv.connectionLimit,
    namedPlaceholders: true,
    ssl: dbEnv.ssl ? {} : undefined,
  };
}

export const mysqlConfig = createMysqlConfig();
