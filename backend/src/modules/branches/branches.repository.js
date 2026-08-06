import { randomUUID } from 'node:crypto';

import { getPool } from '../../db/pool.js';

const mapBranch = (row) => ({
  id: row.id,
  name: row.name,
  region: row.region,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function createBranchesRepository(pool = getPool()) {
  return {
    async listBranches() {
      const [rows] = await pool.query(
        'SELECT * FROM branches ORDER BY name ASC, created_at ASC',
      );
      return rows.map(mapBranch);
    },

    async findBranchById(branchId) {
      const [rows] = await pool.query('SELECT * FROM branches WHERE id = ? LIMIT 1', [
        branchId,
      ]);
      return rows[0] ? mapBranch(rows[0]) : null;
    },

    async createBranch({ name, region }) {
      const id = randomUUID();

      await pool.query(
        `INSERT INTO branches (id, name, region, status)
         VALUES (?, ?, ?, 'active')`,
        [id, name, region ?? null],
      );

      return this.findBranchById(id);
    },

    async updateBranch(branchId, { name, region }) {
      await pool.query(
        `UPDATE branches
         SET name = COALESCE(?, name),
             region = ?
         WHERE id = ?`,
        [name ?? null, region ?? null, branchId],
      );

      return this.findBranchById(branchId);
    },

    async updateBranchStatus(branchId, status) {
      await pool.query('UPDATE branches SET status = ? WHERE id = ?', [status, branchId]);
      return this.findBranchById(branchId);
    },
  };
}
