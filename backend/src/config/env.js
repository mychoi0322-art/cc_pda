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
  return {
    nodeEnv: source.NODE_ENV ?? 'development',
    host: source.HOST ?? '127.0.0.1',
    port: parseInteger(source.PORT, 3000),
    db: {
      host: source.DB_HOST ?? '127.0.0.1',
      port: parseInteger(source.DB_PORT, 3306),
      name: source.DB_NAME ?? 'cc_pda',
      user: source.DB_USER ?? 'cc_pda_app',
      password: source.DB_PASSWORD ?? '',
      connectionLimit: parseInteger(source.DB_CONNECTION_LIMIT, 10),
      ssl: parseBoolean(source.DB_SSL, false),
    },
    auth: {
      jwtAccessSecret: source.JWT_ACCESS_SECRET ?? 'development_only_change_me',
      jwtAccessExpiresInSeconds: parseInteger(source.JWT_ACCESS_EXPIRES_IN_SECONDS, 900),
      refreshTokenExpiresInDays: parseInteger(source.REFRESH_TOKEN_EXPIRES_IN_DAYS, 14),
    },
  };
}

export const env = createEnv();
