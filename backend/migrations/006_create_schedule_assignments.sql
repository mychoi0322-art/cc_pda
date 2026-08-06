CREATE TABLE IF NOT EXISTS schedule_assignees (
  id CHAR(36) NOT NULL,
  schedule_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  assigned_by CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_schedule_assignees_schedule_user (schedule_id, user_id),
  KEY idx_schedule_assignees_schedule_id (schedule_id),
  KEY idx_schedule_assignees_user_id (user_id),
  CONSTRAINT fk_schedule_assignees_schedule_id
    FOREIGN KEY (schedule_id) REFERENCES schedules (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_assignees_user_id
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_assignees_assigned_by
    FOREIGN KEY (assigned_by) REFERENCES users (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_confirmations (
  id CHAR(36) NOT NULL,
  schedule_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  confirmed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_schedule_confirmations_schedule_user (schedule_id, user_id),
  KEY idx_schedule_confirmations_schedule_id (schedule_id),
  KEY idx_schedule_confirmations_user_id (user_id),
  CONSTRAINT fk_schedule_confirmations_schedule_id
    FOREIGN KEY (schedule_id) REFERENCES schedules (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_schedule_confirmations_user_id
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
