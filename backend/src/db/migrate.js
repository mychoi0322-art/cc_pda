import { getPool, closePool } from './pool.js';
import { listMigrationFiles, readMigration } from './migrations.js';
import { pathToFileURL } from 'node:url';

const createSchemaMigrationsSql = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id VARCHAR(255) NOT NULL,
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

async function getAppliedMigrationIds(connection) {
  const [rows] = await connection.query('SELECT id FROM schema_migrations ORDER BY id ASC');
  return new Set(rows.map((row) => row.id));
}

export async function runMigrations(pool = getPool()) {
  const connection = await pool.getConnection();

  try {
    await connection.query(createSchemaMigrationsSql);
    const appliedMigrationIds = await getAppliedMigrationIds(connection);
    const migrationFiles = await listMigrationFiles();
    const applied = [];

    for (const migrationFile of migrationFiles) {
      if (appliedMigrationIds.has(migrationFile)) {
        continue;
      }

      const migration = await readMigration(migrationFile);
      await connection.beginTransaction();

      try {
        for (const statement of migration.statements) {
          await connection.query(statement);
        }

        await connection.query('INSERT INTO schema_migrations (id) VALUES (?)', [migration.id]);
        await connection.commit();
        applied.push(migration.id);
      } catch (error) {
        await connection.rollback();
        throw error;
      }
    }

    return applied;
  } finally {
    connection.release();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const applied = await runMigrations();
    console.log(`Applied migrations: ${applied.length ? applied.join(', ') : 'none'}`);
  } finally {
    await closePool();
  }
}
