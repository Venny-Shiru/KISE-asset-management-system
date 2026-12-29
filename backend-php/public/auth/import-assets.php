<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';
require_once __DIR__ . '/../../src/inventory.php';

kise_require_service_secret();
kise_require_method('POST');

function kise_import_asset_text(array $row, string $key, int $maxLength, bool $required = false): ?string
{
    $value = $row[$key] ?? '';
    if (!is_string($value) && !is_numeric($value)) {
        return null;
    }

    $value = trim((string) $value);
    if (($required && $value === '') || strlen($value) > $maxLength) {
        return null;
    }

    return $value;
}

function kise_import_asset_status(string $value): ?string
{
    return match (strtolower(trim($value))) {
        '', 'in stock', 'available', 'in_stock' => 'in_stock',
        'assigned' => 'assigned',
        'in repair', 'in_repair', 'repair' => 'in_repair',
        'maintenance', 'maintenance due' => 'maintenance',
        'retired' => 'retired',
        default => null,
    };
}

function kise_import_laptop_value(?string $value): array
{
    $normalized = strtolower(trim($value ?? ''));
    if ($normalized === '') {
        return [true, null];
    }
    if (in_array($normalized, ['yes', 'y', 'true', '1', 'x', 'laptop'], true)) {
        return [true, true];
    }
    if (in_array($normalized, ['no', 'n', 'false', '0', 'desktop'], true)) {
        return [true, false];
    }
    return [false, null];
}

$payload = kise_read_json();
$type = $payload['inventoryType'] ?? null;
$rows = $payload['rows'] ?? null;
$createdBy = filter_var($payload['createdBy'] ?? null, FILTER_VALIDATE_INT);

if (!in_array($type, ['assistive', 'ict'], true) || !is_array($rows) || !array_is_list($rows) || count($rows) > 5000 || !$createdBy) {
    kise_respond(400, ['error' => 'The import must contain a supported inventory type and no more than 5,000 rows.']);
}

try {
    $pdo = kise_database();
    $pdo->beginTransaction();
    $insert = $pdo->prepare(
        'INSERT INTO assets (
            asset_tag, inventory_type, asset_name, category, is_laptop, serial_number, monitor_id,
            monitor_serial_number, location, assigned_to, status, created_by
         ) VALUES (
            :asset_tag, :inventory_type, :name, :category, :is_laptop, :serial_number, :monitor_id,
            :monitor_serial_number, :location, :assigned_to, :status, :created_by
         )'
    );
    $maintenanceInsert = $pdo->prepare(
        'INSERT INTO ict_maintenance (
            asset_id, schedule_year, half_year_number, scheduled_date, status, os_updated,
            antivirus_status, other_core_updates, computer_domain_name, december_2026_maintenance, comment,
            obsolete_item, created_by, completed_at
         ) VALUES (
            :asset_id, 2026, 2, :scheduled_date, :status, :os_updated, :antivirus_status,
            :other_core_updates, :computer_domain_name, :december_maintenance, :comment, :obsolete_item,
            :created_by, :completed_at
         )'
    );
    $imported = 0;
    $skipped = 0;
    $errors = [];
    $warnings = [];
    $seen = [];

    foreach ($rows as $index => $row) {
        if (!is_array($row)) {
            $skipped++;
            $errors[] = ['row' => $index + 2, 'assetTag' => '', 'message' => 'The row is not a valid record.'];
            continue;
        }

        $sourceRow = filter_var($row['sourceRow'] ?? null, FILTER_VALIDATE_INT);
        $rowNumber = $sourceRow !== false && $sourceRow >= 2 && $sourceRow <= 5001 ? $sourceRow : $index + 2;

        $assetTag = kise_import_asset_text($row, 'assetTag', 80);
        $name = kise_import_asset_text($row, 'name', 200, true);
        $category = kise_import_asset_text($row, 'category', 120, $type === 'assistive');
        $serialNumber = kise_import_asset_text($row, 'serialNumber', 120);
        $monitorId = kise_import_asset_text($row, 'monitorId', 80);
        $monitorSerialNumber = kise_import_asset_text($row, 'monitorSerialNumber', 120);
        $computerDomainName = kise_import_asset_text($row, 'computerDomainName', 255);
        $location = kise_import_asset_text($row, 'location', 255);
        $assignedTo = kise_import_asset_text($row, 'assignedTo', 255);
        $osUpdated = kise_import_asset_text($row, 'osUpdated', 120);
        $antivirusStatus = kise_import_asset_text($row, 'antivirusStatus', 120);
        $otherCoreUpdates = kise_import_asset_text($row, 'otherCoreUpdates', 120);
        $decemberMaintenance = kise_import_asset_text($row, 'decemberMaintenance', 120);
        $comment = kise_import_asset_text($row, 'comment', 4000);
        $obsoleteItem = kise_import_asset_text($row, 'obsoleteItem', 120);
        $isLaptopInput = kise_import_asset_text($row, 'isLaptop', 40);
        [$isLaptopValid, $isLaptop] = kise_import_laptop_value($isLaptopInput);
        $statusInput = kise_import_asset_text($row, 'status', 40);
        $status = $statusInput !== null ? kise_import_asset_status($statusInput) : null;

        $message = null;
        if ($name === null) {
            $message = 'Asset name is required and must be 200 characters or fewer.';
        } elseif ($type === 'assistive' && ($assetTag === null || $assetTag === '' || !preg_match('/^[A-Za-z0-9][A-Za-z0-9._\/-]{0,79}$/', $assetTag))) {
            $message = 'Asset tag is required and must contain only letters, numbers, dots, underscores, slashes, or hyphens.';
        } elseif ($type === 'ict' && $assetTag !== null && $assetTag !== '' && !preg_match('/^[A-Za-z0-9][A-Za-z0-9._\/-]{0,79}$/', $assetTag)) {
            $message = 'Comp ID must contain only letters, numbers, dots, underscores, slashes, or hyphens.';
        } elseif ($type === 'assistive' && $category === null) {
            $message = 'Category is required and must be 120 characters or fewer.';
        } elseif (
            $serialNumber === null || $monitorId === null || $monitorSerialNumber === null
            || $computerDomainName === null || $location === null || $assignedTo === null
            || $osUpdated === null || $antivirusStatus === null || $otherCoreUpdates === null
            || $decemberMaintenance === null || $comment === null || $obsoleteItem === null
            || $status === null || !$isLaptopValid
        ) {
            $message = 'A field exceeds its allowed length or the status is unsupported.';
        } elseif ($type === 'ict' && $status === 'assigned' && $assignedTo === '') {
            $message = 'An assigned ICT asset must include a staff name.';
        }

        if ($message !== null) {
            $skipped++;
            $errors[] = ['row' => $rowNumber, 'assetTag' => $assetTag ?? '', 'message' => $message];
            continue;
        }

        $providedAssetTag = $assetTag;
        if ($type === 'ict' && ($assetTag === null || $assetTag === '')) {
            $assetTag = kise_inventory_asset_tag([
                $serialNumber,
                $monitorId,
                $monitorSerialNumber,
                $computerDomainName,
            ]);
        }
        if (isset($seen[strtolower($assetTag)])) {
            $skipped++;
            $errors[] = ['row' => $rowNumber, 'assetTag' => $assetTag, 'message' => 'This asset tag appears more than once in the file.'];
            continue;
        }
        $seen[strtolower($assetTag)] = true;
        $rowCategory = $type === 'ict'
            ? ($isLaptop === true ? 'Laptop' : ($isLaptop === false ? 'Desktop' : 'ICT equipment'))
            : $category;
        $assigned = $type === 'ict' && $assignedTo !== '' ? $assignedTo : null;
        $rowStatus = $statusInput === '' ? ($assigned !== null ? 'assigned' : 'in_stock') : $status;
        $clientAssignmentIgnored = $type === 'assistive' && ($assignedTo !== '' || $status === 'assigned');
        if ($clientAssignmentIgnored) {
            $rowStatus = 'in_stock';
        }
        if ($clientAssignmentIgnored) {
            $warnings[] = ['row' => $rowNumber, 'assetTag' => $assetTag, 'message' => 'Client assignment was not imported; this asset remains unassigned.'];
        }
        if ($type === 'ict' && ($providedAssetTag === null || $providedAssetTag === '')) {
            $warnings[] = [
                'row' => $rowNumber,
                'assetTag' => $assetTag,
                'message' => 'Comp ID was blank; an available serial, monitor, or domain identifier was used, or a new tag was generated.',
            ];
        }

        try {
            $insert->execute([
                'asset_tag' => $assetTag,
                'inventory_type' => $type,
                'name' => $name,
                'category' => $rowCategory,
                'is_laptop' => $type === 'ict' && $isLaptop !== null ? (int) $isLaptop : null,
                'serial_number' => $serialNumber !== '' ? $serialNumber : null,
                'monitor_id' => $monitorId !== '' ? $monitorId : null,
                'monitor_serial_number' => $monitorSerialNumber !== '' ? $monitorSerialNumber : null,
                'location' => $location !== '' ? $location : null,
                'assigned_to' => $assigned,
                'status' => $rowStatus,
                'created_by' => $createdBy,
            ]);
            $assetId = (int) $pdo->lastInsertId();
        } catch (PDOException $error) {
            if (($error->errorInfo[1] ?? null) !== 1062) {
                throw $error;
            }

            $skipped++;
            $errors[] = ['row' => $rowNumber, 'assetTag' => $assetTag, 'message' => 'An asset with this tag already exists.'];
            continue;
        }

        $imported++;
        if (
            $type === 'ict'
            && ($osUpdated !== '' || $antivirusStatus !== '' || $otherCoreUpdates !== '' || $computerDomainName !== ''
                || $decemberMaintenance !== '' || $comment !== '' || $obsoleteItem !== '')
        ) {
            $checklistComplete = in_array(strtolower($decemberMaintenance), ['done', 'completed', 'yes'], true);
            $maintenanceInsert->execute([
                'asset_id' => $assetId,
                'scheduled_date' => '2026-12-31',
                'status' => $checklistComplete ? 'completed' : 'scheduled',
                'os_updated' => $osUpdated !== '' ? $osUpdated : null,
                'antivirus_status' => $antivirusStatus !== '' ? $antivirusStatus : null,
                'other_core_updates' => $otherCoreUpdates !== '' ? $otherCoreUpdates : null,
                'computer_domain_name' => $computerDomainName !== '' ? $computerDomainName : null,
                'december_maintenance' => $decemberMaintenance !== '' ? $decemberMaintenance : null,
                'comment' => $comment !== '' ? $comment : null,
                'obsolete_item' => $obsoleteItem !== '' ? $obsoleteItem : null,
                'created_by' => $createdBy,
                'completed_at' => $checklistComplete ? date('Y-m-d H:i:s') : null,
            ]);
        }
    }

    $pdo->commit();
    kise_respond(200, ['imported' => $imported, 'skipped' => $skipped, 'errors' => $errors, 'warnings' => $warnings]);
} catch (Throwable) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('KISE inventory service could not complete an asset import.');
    kise_respond(503, ['error' => 'The inventory service could not complete the import.']);
}
