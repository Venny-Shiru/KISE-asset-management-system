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
