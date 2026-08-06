import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { listMigrationFiles, readMigration, splitSqlStatements } from './migrations.js';

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);
const migrationsDir = path.resolve(currentDir, '../../migrations');

test('listMigrationFiles returns ordered SQL migrations', async () => {
  const files = await listMigrationFiles(migrationsDir);

  assert.deepEqual(files, [
    '001_create_branches_users.sql',
    '002_create_refresh_tokens.sql',
    '003_create_construction_types.sql',
    '004_create_projects.sql',
    '005_create_schedules.sql',
    '006_create_schedule_assignments.sql',
  ]);
});

test('001_create_branches_users migration contains branches and users tables', async () => {
  const migration = await readMigration('001_create_branches_users.sql', migrationsDir);

  assert.equal(migration.id, '001_create_branches_users.sql');
  assert.equal(migration.statements.length, 2);
  assert.match(migration.statements[0], /CREATE TABLE IF NOT EXISTS branches/i);
  assert.match(migration.statements[1], /CREATE TABLE IF NOT EXISTS users/i);
  assert.match(migration.statements[1], /FOREIGN KEY \(branch_id\) REFERENCES branches \(id\)/i);
});

test('splitSqlStatements strips SQL comment lines', async () => {
  const sql = await readFile(path.join(migrationsDir, '001_create_branches_users.sql'), 'utf8');
  const statements = splitSqlStatements(`-- setup\n${sql}`);

  assert.equal(statements.length, 2);
  assert.ok(statements.every((statement) => !statement.startsWith('--')));
});

test('002_create_refresh_tokens migration references users table', async () => {
  const migration = await readMigration('002_create_refresh_tokens.sql', migrationsDir);

  assert.equal(migration.statements.length, 1);
  assert.match(migration.statements[0], /CREATE TABLE IF NOT EXISTS refresh_tokens/i);
  assert.match(migration.statements[0], /FOREIGN KEY \(user_id\) REFERENCES users \(id\)/i);
});

test('003_create_construction_types migration contains construction type tables', async () => {
  const migration = await readMigration('003_create_construction_types.sql', migrationsDir);

  assert.equal(migration.statements.length, 2);
  assert.match(migration.statements[0], /CREATE TABLE IF NOT EXISTS construction_types/i);
  assert.match(migration.statements[1], /CREATE TABLE IF NOT EXISTS schedule_item_types/i);
  assert.match(
    migration.statements[1],
    /FOREIGN KEY \(construction_type_id\) REFERENCES construction_types \(id\)/i,
  );
});

test('004_create_projects migration contains projects table references', async () => {
  const migration = await readMigration('004_create_projects.sql', migrationsDir);

  assert.equal(migration.statements.length, 1);
  assert.match(migration.statements[0], /CREATE TABLE IF NOT EXISTS projects/i);
  assert.match(
    migration.statements[0],
    /FOREIGN KEY \(construction_type_id\) REFERENCES construction_types \(id\)/i,
  );
  assert.match(migration.statements[0], /FOREIGN KEY \(branch_id\) REFERENCES branches \(id\)/i);
  assert.match(migration.statements[0], /FOREIGN KEY \(created_by\) REFERENCES users \(id\)/i);
});

test('005_create_schedules migration contains schedules table references', async () => {
  const migration = await readMigration('005_create_schedules.sql', migrationsDir);

  assert.equal(migration.statements.length, 1);
  assert.match(migration.statements[0], /CREATE TABLE IF NOT EXISTS schedules/i);
  assert.match(migration.statements[0], /FOREIGN KEY \(project_id\) REFERENCES projects \(id\)/i);
  assert.match(
    migration.statements[0],
    /FOREIGN KEY \(schedule_item_type_id\) REFERENCES schedule_item_types \(id\)/i,
  );
  assert.match(migration.statements[0], /FOREIGN KEY \(branch_id\) REFERENCES branches \(id\)/i);
});

test('006_create_schedule_assignments migration contains assignment tables', async () => {
  const migration = await readMigration('006_create_schedule_assignments.sql', migrationsDir);

  assert.equal(migration.statements.length, 2);
  assert.match(migration.statements[0], /CREATE TABLE IF NOT EXISTS schedule_assignees/i);
  assert.match(migration.statements[1], /CREATE TABLE IF NOT EXISTS schedule_confirmations/i);
  assert.match(
    migration.statements[0],
    /FOREIGN KEY \(schedule_id\) REFERENCES schedules \(id\)/i,
  );
  assert.match(
    migration.statements[1],
    /FOREIGN KEY \(schedule_id\) REFERENCES schedules \(id\)/i,
  );
});
