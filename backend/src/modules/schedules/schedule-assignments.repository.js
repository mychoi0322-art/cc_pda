import { randomUUID } from 'node:crypto';

import { getPool } from '../../db/pool.js';

const mapAssignee = (row) => ({
  id: row.id,
  scheduleId: row.schedule_id,
  userId: row.user_id,
  assignedBy: row.assigned_by,
  createdAt: row.created_at,
});

const mapConfirmation = (row) => ({
  id: row.id,
  scheduleId: row.schedule_id,
  userId: row.user_id,
  confirmedAt: row.confirmed_at,
  createdAt: row.created_at,
});

export function createScheduleAssignmentsRepository(pool = getPool()) {
  return {
    async listAssignees(scheduleId) {
      const [rows] = await pool.query(
        'SELECT * FROM schedule_assignees WHERE schedule_id = ? ORDER BY created_at ASC',
        [scheduleId],
      );
      return rows.map(mapAssignee);
    },

    async findAssignee(scheduleId, userId) {
      const [rows] = await pool.query(
        'SELECT * FROM schedule_assignees WHERE schedule_id = ? AND user_id = ? LIMIT 1',
        [scheduleId, userId],
      );
      return rows[0] ? mapAssignee(rows[0]) : null;
    },

    async createAssignee({ scheduleId, userId, assignedBy }) {
      const id = randomUUID();
      await pool.query(
        `INSERT INTO schedule_assignees (id, schedule_id, user_id, assigned_by)
         VALUES (?, ?, ?, ?)`,
        [id, scheduleId, userId, assignedBy],
      );
      return this.findAssignee(scheduleId, userId);
    },

    async removeAssignee(scheduleId, userId) {
      await pool.query('DELETE FROM schedule_assignees WHERE schedule_id = ? AND user_id = ?', [
        scheduleId,
        userId,
      ]);
    },

    async findConfirmation(scheduleId, userId) {
      const [rows] = await pool.query(
        'SELECT * FROM schedule_confirmations WHERE schedule_id = ? AND user_id = ? LIMIT 1',
        [scheduleId, userId],
      );
      return rows[0] ? mapConfirmation(rows[0]) : null;
    },

    async createConfirmation({ scheduleId, userId }) {
      const id = randomUUID();
      await pool.query(
        `INSERT INTO schedule_confirmations (id, schedule_id, user_id)
         VALUES (?, ?, ?)`,
        [id, scheduleId, userId],
      );
      return this.findConfirmation(scheduleId, userId);
    },
  };
}
