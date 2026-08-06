CREATE TABLE IF NOT EXISTS schedules (
  id CHAR(36) NOT NULL,
  project_id CHAR(36) NOT NULL,
  schedule_item_type_id CHAR(36) NOT NULL,
  branch_id CHAR(36) NOT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
  memo TEXT NULL,
  created_by CHAR(36) NOT NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_schedules_project_id (project_id),
  KEY idx_schedules_schedule_item_type_id (schedule_item_type_id),
  KEY idx_schedules_branch_id (branch_id),
  KEY idx_schedules_start_at (start_at),
  KEY idx_schedules_status (status),
  CONSTRAINT fk_schedules_project_id
    FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_schedule_item_type_id
    FOREIGN KEY (schedule_item_type_id) REFERENCES schedule_item_types (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_branch_id
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_updated_by
    FOREIGN KEY (updated_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT chk_schedules_status CHECK (
    status IN ('scheduled', 'changed', 'confirmed', 'in_progress', 'completed', 'cancelled')
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
