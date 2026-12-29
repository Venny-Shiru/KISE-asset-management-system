ALTER TABLE assets
    ADD COLUMN is_laptop TINYINT(1) NULL AFTER category,
    ADD COLUMN monitor_id VARCHAR(80) NULL AFTER serial_number,
    ADD COLUMN monitor_serial_number VARCHAR(120) NULL AFTER monitor_id,
    ADD COLUMN computer_domain_name VARCHAR(255) NULL AFTER monitor_serial_number,
    ADD COLUMN os_updated VARCHAR(120) NULL AFTER assigned_to,
    ADD COLUMN antivirus_status VARCHAR(120) NULL AFTER os_updated,
    ADD COLUMN other_core_updates VARCHAR(120) NULL AFTER antivirus_status,
    ADD COLUMN december_2026_maintenance VARCHAR(120) NULL AFTER other_core_updates,
    ADD COLUMN comment TEXT NULL AFTER december_2026_maintenance,
    ADD COLUMN obsolete_item VARCHAR(120) NULL AFTER comment;
