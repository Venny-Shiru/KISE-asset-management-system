CREATE TABLE users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'store', 'ict') NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_attempts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_login_attempts_email_time (email_hash, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    asset_tag VARCHAR(80) NOT NULL UNIQUE,
    inventory_type ENUM('assistive', 'ict') NOT NULL,
    asset_name VARCHAR(200) NOT NULL,
    category VARCHAR(120) NOT NULL,
    is_laptop TINYINT(1) NULL,
    serial_number VARCHAR(120) NULL,
    monitor_id VARCHAR(80) NULL,
    monitor_serial_number VARCHAR(120) NULL,
    location VARCHAR(255) NULL,
    assigned_to VARCHAR(255) NULL,
    status ENUM('in_stock', 'assigned', 'in_repair', 'maintenance', 'retired') NOT NULL DEFAULT 'in_stock',
    created_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_assets_type_status (inventory_type, status),
    INDEX idx_assets_assigned_to (assigned_to),
    CONSTRAINT fk_assets_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ict_maintenance (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    asset_id BIGINT UNSIGNED NOT NULL,
    schedule_year SMALLINT UNSIGNED NOT NULL,
    half_year_number TINYINT UNSIGNED NOT NULL,
    scheduled_date DATE NOT NULL,
    status ENUM('scheduled', 'completed') NOT NULL DEFAULT 'scheduled',
    os_updated VARCHAR(120) NULL,
    antivirus_status VARCHAR(120) NULL,
    other_core_updates VARCHAR(120) NULL,
    computer_domain_name VARCHAR(255) NULL,
    december_2026_maintenance VARCHAR(120) NULL,
    comment TEXT NULL,
    obsolete_item VARCHAR(120) NULL,
    created_by BIGINT UNSIGNED NULL,
    completed_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_ict_maintenance_asset_half_year (asset_id, schedule_year, half_year_number),
    INDEX idx_ict_maintenance_schedule (schedule_year, half_year_number, status, scheduled_date),
    CONSTRAINT fk_ict_maintenance_asset FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    CONSTRAINT fk_ict_maintenance_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS repair_tickets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    client_name VARCHAR(160) NOT NULL,
    school_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(32) NOT NULL,
    asset_tag VARCHAR(80) NULL,
    issue_type VARCHAR(40) NOT NULL,
    issue_description TEXT NOT NULL,
    source ENUM('ussd') NOT NULL DEFAULT 'ussd',
    status ENUM('submitted', 'assessment', 'awaiting_parts', 'in_repair', 'completed') NOT NULL DEFAULT 'submitted',
    ussd_session_id VARCHAR(128) NULL,
    updated_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_repair_tickets_ussd_session_id (ussd_session_id),
    INDEX idx_repair_tickets_status_created (status, created_at),
    INDEX idx_repair_tickets_asset_tag (asset_tag),
    CONSTRAINT fk_repair_tickets_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS support_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    request_type ENUM('ticket', 'feedback') NOT NULL,
    subject VARCHAR(180) NOT NULL,
    request_message TEXT NOT NULL,
    status ENUM('open', 'in_progress', 'resolved') NOT NULL DEFAULT 'open',
    created_by BIGINT UNSIGNED NULL,
    updated_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_support_requests_status_created (status, created_at),
    CONSTRAINT fk_support_requests_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_support_requests_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
