CREATE TABLE IF NOT EXISTS assets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    asset_tag VARCHAR(80) NOT NULL UNIQUE,
    inventory_type ENUM('assistive', 'ict') NOT NULL,
    asset_name VARCHAR(200) NOT NULL,
    category VARCHAR(120) NOT NULL,
    serial_number VARCHAR(120) NULL,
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
