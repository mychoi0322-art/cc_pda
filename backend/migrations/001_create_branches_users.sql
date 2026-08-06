CREATE TABLE IF NOT EXISTS branches (
  id CHAR(36) NOT NULL,
  name VARCHAR(100) NOT NULL,
  region VARCHAR(100) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_branches_name (name),
  KEY idx_branches_status (status),
  CONSTRAINT chk_branches_status CHECK (status IN ('active', 'inactive'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL,
  branch_id CHAR(36) NULL,
  role VARCHAR(40) NOT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NULL,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_branch_id (branch_id),
  KEY idx_users_role (role),
  KEY idx_users_status (status),
  CONSTRAINT fk_users_branch_id
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT chk_users_role CHECK (
    role IN ('head_admin', 'branch_manager', 'field_staff', 'developer_admin')
  ),
  CONSTRAINT chk_users_status CHECK (status IN ('active', 'inactive', 'deleted'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
