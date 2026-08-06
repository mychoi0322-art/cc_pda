import { randomUUID } from 'node:crypto';

import { getPool } from '../../db/pool.js';

const mapConstructionType = (row) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  isActive: Boolean(row.is_active),
  sortOrder: row.sort_order,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapScheduleItemType = (row) => ({
  id: row.id,
  constructionTypeId: row.construction_type_id,
  name: row.name,
  color: row.color,
  defaultDurationMinutes: row.default_duration_minutes,
  isRange: Boolean(row.is_range),
  isActive: Boolean(row.is_active),
  sortOrder: row.sort_order,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function createConstructionTypesRepository(pool = getPool()) {
  return {
    async listConstructionTypes() {
      const [rows] = await pool.query(
        'SELECT * FROM construction_types ORDER BY sort_order ASC, name ASC',
      );
      return rows.map(mapConstructionType);
    },

    async findConstructionTypeById(typeId) {
      const [rows] = await pool.query(
        'SELECT * FROM construction_types WHERE id = ? LIMIT 1',
        [typeId],
      );
      return rows[0] ? mapConstructionType(rows[0]) : null;
    },

    async createConstructionType({ name, description, sortOrder }) {
      const id = randomUUID();
      await pool.query(
        `INSERT INTO construction_types (id, name, description, sort_order)
         VALUES (?, ?, ?, ?)`,
        [id, name, description ?? null, sortOrder],
      );
      return this.findConstructionTypeById(id);
    },

    async updateConstructionType(typeId, updates) {
      await pool.query(
        `UPDATE construction_types
         SET name = ?, description = ?, sort_order = ?
         WHERE id = ?`,
        [updates.name, updates.description ?? null, updates.sortOrder, typeId],
      );
      return this.findConstructionTypeById(typeId);
    },

    async updateConstructionTypeActive(typeId, isActive) {
      await pool.query('UPDATE construction_types SET is_active = ? WHERE id = ?', [
        isActive,
        typeId,
      ]);
      return this.findConstructionTypeById(typeId);
    },

    async listScheduleItemTypes(constructionTypeId) {
      const [rows] = await pool.query(
        `SELECT * FROM schedule_item_types
         WHERE construction_type_id = ?
         ORDER BY sort_order ASC, name ASC`,
        [constructionTypeId],
      );
      return rows.map(mapScheduleItemType);
    },

    async findScheduleItemTypeById(itemTypeId) {
      const [rows] = await pool.query(
        'SELECT * FROM schedule_item_types WHERE id = ? LIMIT 1',
        [itemTypeId],
      );
      return rows[0] ? mapScheduleItemType(rows[0]) : null;
    },

    async createScheduleItemType(itemType) {
      const id = randomUUID();
      await pool.query(
        `INSERT INTO schedule_item_types (
           id, construction_type_id, name, color, default_duration_minutes,
           is_range, sort_order
         )
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          itemType.constructionTypeId,
          itemType.name,
          itemType.color ?? null,
          itemType.defaultDurationMinutes ?? null,
          itemType.isRange,
          itemType.sortOrder,
        ],
      );
      return this.findScheduleItemTypeById(id);
    },

    async updateScheduleItemType(itemTypeId, updates) {
      await pool.query(
        `UPDATE schedule_item_types
         SET name = ?,
             color = ?,
             default_duration_minutes = ?,
             is_range = ?,
             sort_order = ?
         WHERE id = ?`,
        [
          updates.name,
          updates.color ?? null,
          updates.defaultDurationMinutes ?? null,
          updates.isRange,
          updates.sortOrder,
          itemTypeId,
        ],
      );
      return this.findScheduleItemTypeById(itemTypeId);
    },

    async updateScheduleItemTypeActive(itemTypeId, isActive) {
      await pool.query('UPDATE schedule_item_types SET is_active = ? WHERE id = ?', [
        isActive,
        itemTypeId,
      ]);
      return this.findScheduleItemTypeById(itemTypeId);
    },
  };
}
