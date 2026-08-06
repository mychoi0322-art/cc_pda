import { randomUUID } from 'node:crypto';

import { getPool } from '../../db/pool.js';

const mapProject = (row) => ({
  id: row.id,
  constructionTypeId: row.construction_type_id,
  branchId: row.branch_id,
  storeName: row.store_name,
  address: row.address,
  siteManagerName: row.site_manager_name,
  siteManagerPhone: row.site_manager_phone,
  memo: row.memo,
  status: row.status,
  createdBy: row.created_by,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function createProjectsRepository(pool = getPool()) {
  return {
    async listProjects({ branchId } = {}) {
      const params = [];
      const where = branchId ? 'WHERE branch_id = ?' : '';

      if (branchId) {
        params.push(branchId);
      }

      const [rows] = await pool.query(
        `SELECT * FROM projects ${where} ORDER BY created_at DESC, store_name ASC`,
        params,
      );
      return rows.map(mapProject);
    },

    async findProjectById(projectId) {
      const [rows] = await pool.query('SELECT * FROM projects WHERE id = ? LIMIT 1', [
        projectId,
      ]);
      return rows[0] ? mapProject(rows[0]) : null;
    },

    async createProject(project) {
      const id = randomUUID();

      await pool.query(
        `INSERT INTO projects (
           id, construction_type_id, branch_id, store_name, address,
           site_manager_name, site_manager_phone, memo, status, created_by
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          project.constructionTypeId,
          project.branchId,
          project.storeName,
          project.address,
          project.siteManagerName ?? null,
          project.siteManagerPhone ?? null,
          project.memo ?? null,
          project.status,
          project.createdBy,
        ],
      );

      return this.findProjectById(id);
    },

    async updateProject(projectId, updates) {
      await pool.query(
        `UPDATE projects
         SET construction_type_id = ?,
             branch_id = ?,
             store_name = ?,
             address = ?,
             site_manager_name = ?,
             site_manager_phone = ?,
             memo = ?,
             status = ?
         WHERE id = ?`,
        [
          updates.constructionTypeId,
          updates.branchId,
          updates.storeName,
          updates.address,
          updates.siteManagerName ?? null,
          updates.siteManagerPhone ?? null,
          updates.memo ?? null,
          updates.status,
          projectId,
        ],
      );

      return this.findProjectById(projectId);
    },

    async updateProjectStatus(projectId, status) {
      await pool.query('UPDATE projects SET status = ? WHERE id = ?', [status, projectId]);
      return this.findProjectById(projectId);
    },
  };
}
