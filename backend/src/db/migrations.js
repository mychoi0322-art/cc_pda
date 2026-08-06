import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);
export const defaultMigrationsDir = path.resolve(currentDir, '../../migrations');

export async function listMigrationFiles(migrationsDir = defaultMigrationsDir) {
  const entries = await readdir(migrationsDir, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && /^\d+_.+\.sql$/.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

export async function readMigration(migrationFile, migrationsDir = defaultMigrationsDir) {
  const sql = await readFile(path.join(migrationsDir, migrationFile), 'utf8');

  return {
    id: migrationFile,
    statements: splitSqlStatements(sql),
  };
}

export function splitSqlStatements(sql) {
  return sql
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('--'))
    .join('\n')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
}
