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

const mapRefreshToken = (row) => ({
  id: row.id,
  userId: row.user_id,
  tokenHash: row.token_hash,
  expiresAt: row.expires_at,
  revokedAt: row.revoked_at,
  createdAt: row.created_at,
});

export function createAuthRepository(pool = getPool()) {
  return {
    async findUserByEmail(email) {
      const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
      return rows[0] ? mapUser(rows[0]) : null;
    },

    async findUserById(userId) {
      const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);
      return rows[0] ? mapUser(rows[0]) : null;
    },

    async updateLastLogin(userId) {
      await pool.query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [userId]);
    },

    async createRefreshToken({ userId, tokenHash, expiresAt }) {
      const id = randomUUID();
      await pool.query(
        `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
         VALUES (?, ?, ?, ?)`,
        [id, userId, tokenHash, expiresAt],
      );
      return id;
    },

    async findRefreshTokenByHash(tokenHash) {
      const [rows] = await pool.query(
        'SELECT * FROM refresh_tokens WHERE token_hash = ? LIMIT 1',
        [tokenHash],
      );
      return rows[0] ? mapRefreshToken(rows[0]) : null;
    },

    async revokeRefreshToken(tokenHash) {
      await pool.query(
        `UPDATE refresh_tokens
         SET revoked_at = CURRENT_TIMESTAMP
         WHERE token_hash = ? AND revoked_at IS NULL`,
        [tokenHash],
      );
    },
  };
}
