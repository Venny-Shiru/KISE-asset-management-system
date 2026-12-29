ALTER TABLE ict_maintenance
    ADD INDEX idx_ict_maintenance_asset_migration (asset_id);

ALTER TABLE ict_maintenance
    DROP INDEX uq_ict_maintenance_asset_quarter,
    DROP INDEX idx_ict_maintenance_schedule,
    CHANGE COLUMN quarter_number half_year_number TINYINT UNSIGNED NOT NULL;

UPDATE ict_maintenance
SET half_year_number = CASE WHEN half_year_number <= 2 THEN 1 ELSE 2 END;

ALTER TABLE ict_maintenance
    ADD UNIQUE KEY uq_ict_maintenance_asset_half_year (asset_id, schedule_year, half_year_number),
    ADD INDEX idx_ict_maintenance_schedule (schedule_year, half_year_number, status, scheduled_date),
    DROP INDEX idx_ict_maintenance_asset_migration;
