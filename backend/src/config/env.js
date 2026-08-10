import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const configDir = dirname(fileURLToPath(import.meta.url));
const backendDir = resolve(configDir, '..', '..');

function parseEnvFile(content) {
  return Object.fromEntries(
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const separatorIndex = line.indexOf('=');
        const key = line.slice(0, separatorIndex).trim();
        const value = line.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, '');
        return [key, value];
      }),
  );
}

function loadLocalEnv(source = process.env) {
  const envFilePath = resolve(backendDir, '.env');

  if (!existsSync(envFilePath)) {
    return source;
  }

  return {
    ...parseEnvFile(readFileSync(envFilePath, 'utf8')),
    ...source,
  };
}

const parseInteger = (value, fallback) => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const parseBoolean = (value, fallback = false) => {
  if (value === undefined) {
    return fallback;
  }

  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
};

export function createEnv(source = process.env) {
  const values = source === process.env ? loadLocalEnv(source) : source;

  return {
    nodeEnv: values.NODE_ENV ?? 'development',
    host: values.HOST ?? '127.0.0.1',
    port: parseInteger(values.PORT, 3000),
    db: {
      host: values.DB_HOST ?? '127.0.0.1',
      port: parseInteger(values.DB_PORT, 3306),
      name: values.DB_NAME ?? 'cc_pda',
      user: values.DB_USER ?? 'cc_pda_app',
      password: values.DB_PASSWORD ?? '',
      connectionLimit: parseInteger(values.DB_CONNECTION_LIMIT, 10),
      ssl: parseBoolean(values.DB_SSL, false),
    },
    auth: {
      jwtAccessSecret: values.JWT_ACCESS_SECRET ?? 'development_only_change_me',
      jwtAccessExpiresInSeconds: parseInteger(values.JWT_ACCESS_EXPIRES_IN_SECONDS, 900),
      refreshTokenExpiresInDays: parseInteger(values.REFRESH_TOKEN_EXPIRES_IN_DAYS, 14),
    },
  };
}

export const env = createEnv();
