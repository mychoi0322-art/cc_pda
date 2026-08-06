import { randomUUID } from 'node:crypto';

import { getPool } from '../../db/pool.js';

const mapSchedule = (row) => ({
  id: row.id,
  projectId: row.project_id,
  scheduleItemTypeId: row.schedule_item_type_id,
  branchId: row.branch_id,
  startAt: row.start_at,
  endAt: row.end_at,
  status: row.status,
  memo: row.memo,
  createdBy: row.created_by,
  updatedBy: row.updated_by,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function createSchedulesRepository(pool = getPool()) {
  return {
    async listSchedules(filters = {}) {
      const conditions = [];
      const params = [];

      if (filters.branchId) {
        conditions.push('branch_id = ?');
        params.push(filters.branchId);
      }

      if (filters.projectId) {
        conditions.push('project_id = ?');
        params.push(filters.projectId);
      }

      if (filters.from) {
        conditions.push('start_at >= ?');
        params.push(filters.from);
      }

      if (filters.to) {
        conditions.push('start_at < ?');
        params.push(filters.to);
      }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const [rows] = await pool.query(
        `SELECT * FROM schedules ${where} ORDER BY start_at ASC, created_at ASC`,
        params,
      );

      return rows.map(mapSchedule);
    },

    async listSchedulesForAssignee(userId, filters = {}) {
      const conditions = ['sa.user_id = ?'];
      const params = [userId];

      if (filters.from) {
        conditions.push('s.start_at >= ?');
        params.push(filters.from);
      }

      if (filters.to) {
        conditions.push('s.start_at < ?');
        params.push(filters.to);
      }

      const [rows] = await pool.query(
        `SELECT s.*
         FROM schedules s
         INNER JOIN schedule_assignees sa ON sa.schedule_id = s.id
         WHERE ${conditions.join(' AND ')}
         ORDER BY s.start_at ASC, s.created_at ASC`,
        params,
      );

      return rows.map(mapSchedule);
    },

    async findScheduleById(scheduleId) {
      const [rows] = await pool.query('SELECT * FROM schedules WHERE id = ? LIMIT 1', [
        scheduleId,
      ]);
      return rows[0] ? mapSchedule(rows[0]) : null;
    },

    async createSchedule(schedule) {
      const id = randomUUID();

      await pool.query(
        `INSERT INTO schedules (
           id, project_id, schedule_item_type_id, branch_id, start_at, end_at,
           status, memo, created_by
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          schedule.projectId,
          schedule.scheduleItemTypeId,
          schedule.branchId,
          schedule.startAt,
          schedule.endAt ?? null,
          schedule.status,
          schedule.memo ?? null,
          schedule.createdBy,
        ],
      );

      return this.findScheduleById(id);
    },

    async updateSchedule(scheduleId, updates) {
      await pool.query(
        `UPDATE schedules
         SET project_id = ?,
             schedule_item_type_id = ?,
             branch_id = ?,
             start_at = ?,
             end_at = ?,
             status = ?,
             memo = ?,
             updated_by = ?
         WHERE id = ?`,
        [
          updates.projectId,
          updates.scheduleItemTypeId,
          updates.branchId,
          updates.startAt,
          updates.endAt ?? null,
          updates.status,
          updates.memo ?? null,
          updates.updatedBy,
          scheduleId,
        ],
      );

      return this.findScheduleById(scheduleId);
    },

    async updateScheduleStatus(scheduleId, { status, updatedBy }) {
      await pool.query(
        'UPDATE schedules SET status = ?, updated_by = ? WHERE id = ?',
        [status, updatedBy, scheduleId],
      );
      return this.findScheduleById(scheduleId);
    },
  };
}
