ALTER TABLE ict_maintenance
    ADD COLUMN computer_domain_name VARCHAR(255) NULL AFTER other_core_updates;

UPDATE ict_maintenance m
JOIN assets a ON a.id = m.asset_id
SET m.computer_domain_name = NULLIF(a.computer_domain_name, '')
WHERE a.inventory_type = 'ict'
  AND NULLIF(TRIM(a.computer_domain_name), '') IS NOT NULL;

INSERT IGNORE INTO ict_maintenance (
    asset_id, schedule_year, quarter_number, scheduled_date, computer_domain_name, created_by
)
SELECT
    a.id, 2026, 4, '2026-12-31', NULLIF(a.computer_domain_name, ''), a.created_by
FROM assets a
WHERE a.inventory_type = 'ict'
  AND NULLIF(TRIM(a.computer_domain_name), '') IS NOT NULL
  AND NOT EXISTS (
      SELECT 1
      FROM ict_maintenance m
      WHERE m.asset_id = a.id
        AND m.schedule_year = 2026
        AND m.quarter_number = 4
  );

ALTER TABLE assets
    DROP COLUMN computer_domain_name;
