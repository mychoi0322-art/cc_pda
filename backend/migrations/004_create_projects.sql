CREATE TABLE IF NOT EXISTS projects (
  id CHAR(36) NOT NULL,
  construction_type_id CHAR(36) NOT NULL,
  branch_id CHAR(36) NOT NULL,
  store_name VARCHAR(150) NOT NULL,
  address VARCHAR(255) NOT NULL,
  site_manager_name VARCHAR(100) NULL,
  site_manager_phone VARCHAR(30) NULL,
  memo TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_by CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_projects_construction_type_id (construction_type_id),
  KEY idx_projects_branch_id (branch_id),
  KEY idx_projects_status (status),
  KEY idx_projects_created_by (created_by),
  CONSTRAINT fk_projects_construction_type_id
    FOREIGN KEY (construction_type_id) REFERENCES construction_types (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_projects_branch_id
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_projects_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT chk_projects_status CHECK (status IN ('active', 'completed', 'cancelled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
