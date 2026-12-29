CREATE TABLE IF NOT EXISTS ict_maintenance (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    asset_id BIGINT UNSIGNED NOT NULL,
    schedule_year SMALLINT UNSIGNED NOT NULL,
    quarter_number TINYINT UNSIGNED NOT NULL,
    scheduled_date DATE NOT NULL,
    status ENUM('scheduled', 'completed') NOT NULL DEFAULT 'scheduled',
    os_updated VARCHAR(120) NULL,
    antivirus_status VARCHAR(120) NULL,
    other_core_updates VARCHAR(120) NULL,
    december_2026_maintenance VARCHAR(120) NULL,
    comment TEXT NULL,
    obsolete_item VARCHAR(120) NULL,
    created_by BIGINT UNSIGNED NULL,
    completed_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_ict_maintenance_asset_quarter (asset_id, schedule_year, quarter_number),
    INDEX idx_ict_maintenance_schedule (schedule_year, quarter_number, status, scheduled_date),
    CONSTRAINT fk_ict_maintenance_asset FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    CONSTRAINT fk_ict_maintenance_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO ict_maintenance (
    asset_id, schedule_year, quarter_number, scheduled_date, status, os_updated,
    antivirus_status, other_core_updates, december_2026_maintenance, comment, obsolete_item,
    created_by, completed_at
)
SELECT
    id,
    2026,
    4,
    '2026-12-31',
    CASE
        WHEN LOWER(TRIM(COALESCE(december_2026_maintenance, ''))) IN ('done', 'completed', 'yes') THEN 'completed'
        ELSE 'scheduled'
    END,
    os_updated,
    antivirus_status,
    other_core_updates,
    december_2026_maintenance,
    comment,
    obsolete_item,
    created_by,
    CASE
        WHEN LOWER(TRIM(COALESCE(december_2026_maintenance, ''))) IN ('done', 'completed', 'yes') THEN updated_at
        ELSE NULL
    END
FROM assets
WHERE inventory_type = 'ict'
  AND (
      NULLIF(TRIM(os_updated), '') IS NOT NULL
      OR NULLIF(TRIM(antivirus_status), '') IS NOT NULL
      OR NULLIF(TRIM(other_core_updates), '') IS NOT NULL
      OR NULLIF(TRIM(december_2026_maintenance), '') IS NOT NULL
      OR NULLIF(TRIM(comment), '') IS NOT NULL
      OR NULLIF(TRIM(obsolete_item), '') IS NOT NULL
  );

ALTER TABLE assets
    DROP COLUMN os_updated,
    DROP COLUMN antivirus_status,
    DROP COLUMN other_core_updates,
    DROP COLUMN december_2026_maintenance,
    DROP COLUMN comment,
    DROP COLUMN obsolete_item;
