import { randomUUID } from 'node:crypto';

import { getPool } from '../../db/pool.js';

const mapUser = (row) => ({
  id: row.id,
  branchId: row.branch_id,
  role: row.role,
  name: row.name,
  email: row.email,
  phone: row.phone,
  passwordHash: row.password_hash,
  status: row.status,
  lastLoginAt: row.last_login_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function createUsersRepository(pool = getPool()) {
  return {
    async listUsers({ roles, branchId } = {}) {
      const conditions = [];
      const params = [];

      if (roles?.length) {
        conditions.push(`role IN (${roles.map(() => '?').join(', ')})`);
        params.push(...roles);
      }

      if (branchId !== undefined) {
        conditions.push('branch_id = ?');
        params.push(branchId);
      }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const [rows] = await pool.query(
        `SELECT * FROM users ${where} ORDER BY name ASC, created_at ASC`,
        params,
      );

      return rows.map(mapUser);
    },

    async findUserById(userId) {
      const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);
      return rows[0] ? mapUser(rows[0]) : null;
    },

    async createUser({ branchId, role, name, email, phone, passwordHash, status }) {
      const id = randomUUID();

      await pool.query(
        `INSERT INTO users (id, branch_id, role, name, email, phone, password_hash, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, branchId ?? null, role, name, email ?? null, phone ?? null, passwordHash, status],
      );

      return this.findUserById(id);
    },

    async updateUser(userId, updates) {
      await pool.query(
        `UPDATE users
         SET branch_id = ?,
             name = ?,
             email = ?,
             phone = ?
         WHERE id = ?`,
        [
          updates.branchId ?? null,
          updates.name,
          updates.email ?? null,
          updates.phone ?? null,
          userId,
        ],
      );

      return this.findUserById(userId);
    },

    async updateUserStatus(userId, status) {
      await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, userId]);
      return this.findUserById(userId);
    },
  };
}
