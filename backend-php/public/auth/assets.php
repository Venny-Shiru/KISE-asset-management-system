<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';
require_once __DIR__ . '/../../src/inventory.php';

kise_require_service_secret();

function kise_asset_type(mixed $value): ?string
{
    return in_array($value, ['assistive', 'ict'], true) ? $value : null;
}

function kise_asset_record(array $asset): array
{
    if (array_key_exists('isLaptop', $asset) && $asset['isLaptop'] !== null) {
        $asset['isLaptop'] = (bool) $asset['isLaptop'];
    }

    return $asset;
}

function kise_asset_row(PDO $pdo, string $assetTag, string $inventoryType): ?array
{
    $query = $pdo->prepare(
        'SELECT id, asset_tag AS assetTag, inventory_type AS inventoryType, asset_name AS name,
            category, is_laptop AS isLaptop, serial_number AS serialNumber, monitor_id AS monitorId,
            monitor_serial_number AS monitorSerialNumber, location,
            assigned_to AS assignedTo, status, updated_at AS updatedAt
         FROM assets
         WHERE asset_tag = :asset_tag AND inventory_type = :inventory_type
         LIMIT 1'
    );
    $query->execute(['asset_tag' => $assetTag, 'inventory_type' => $inventoryType]);
    $asset = $query->fetch();
    return $asset ? kise_asset_record($asset) : null;
}

try {
    $pdo = kise_database();
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $type = $_GET['type'] ?? '';
        if ($type !== 'all' && kise_asset_type($type) === null) {
            kise_respond(400, ['error' => 'Choose a valid inventory type.']);
        }

        if ($type === 'all') {
            $query = $pdo->query(
                'SELECT id, asset_tag AS assetTag, inventory_type AS inventoryType, asset_name AS name,
                    category, is_laptop AS isLaptop, serial_number AS serialNumber, monitor_id AS monitorId,
                    monitor_serial_number AS monitorSerialNumber, location,
                    assigned_to AS assignedTo, status, updated_at AS updatedAt
                 FROM assets ORDER BY updated_at DESC, id DESC'
            );
        } else {
            $query = $pdo->prepare(
                'SELECT id, asset_tag AS assetTag, inventory_type AS inventoryType, asset_name AS name,
                    category, is_laptop AS isLaptop, serial_number AS serialNumber, monitor_id AS monitorId,
                    monitor_serial_number AS monitorSerialNumber, location,
                    assigned_to AS assignedTo, status, updated_at AS updatedAt
                 FROM assets WHERE inventory_type = :inventory_type ORDER BY updated_at DESC, id DESC'
            );
            $query->execute(['inventory_type' => $type]);
        }

        kise_respond(200, ['assets' => array_map('kise_asset_record', $query->fetchAll())]);
    }

    if ($method === 'POST') {
        $payload = kise_read_json();
        foreach ([
            'assetTag' => 80,
            'name' => 200,
            'category' => 120,
            'serialNumber' => 120,
            'monitorId' => 80,
            'monitorSerialNumber' => 120,
            'location' => 255,
            'assignedTo' => 255,
        ] as $field => $maxLength) {
            if (isset($payload[$field]) && !is_string($payload[$field])) {
                kise_respond(400, ['error' => 'Enter valid asset details.']);
            }
        }
        if (!isset($payload['name']) || !is_string($payload['name'])) {
            kise_respond(400, ['error' => 'Enter valid asset details.']);
        }

        $type = kise_asset_type($payload['inventoryType'] ?? null);
        $assetTag = trim($payload['assetTag'] ?? '');
        $name = trim($payload['name']);
        $textFields = [];
        $fieldLimits = [
            'category', 'serialNumber', 'monitorId', 'monitorSerialNumber',
            'location', 'assignedTo',
        ];
        $textFields = [];
        foreach ($fieldLimits as $field) {
            $textFields[$field] = trim($payload[$field] ?? '');
        }
        $fieldMaxLengths = [
            'category' => 120,
            'serialNumber' => 120,
            'monitorId' => 80,
            'monitorSerialNumber' => 120,
            'location' => 255,
            'assignedTo' => 255,
        ];
        $fieldsWithinLength = true;
        foreach ($textFields as $field => $value) {
            if (strlen($value) > $fieldMaxLengths[$field]) {
                $fieldsWithinLength = false;
                break;
            }
        }
        $isLaptop = $payload['isLaptop'] ?? null;
        if ($isLaptop !== null && !is_bool($isLaptop)) {
            kise_respond(400, ['error' => 'Enter valid asset details.']);
        }
        $createdBy = filter_var($payload['createdBy'] ?? null, FILTER_VALIDATE_INT);

        if (
            $type === null
            || $name === ''
            || strlen($name) > 200
            || ($type === 'assistive' && ($assetTag === '' || !preg_match('/^[A-Za-z0-9][A-Za-z0-9._\/-]{0,79}$/', $assetTag)))
            || ($type === 'ict' && $assetTag !== '' && !preg_match('/^[A-Za-z0-9][A-Za-z0-9._\/-]{0,79}$/', $assetTag))
            || ($type === 'assistive' && $textFields['category'] === '')
            || !$fieldsWithinLength
            || !$createdBy
        ) {
            kise_respond(400, ['error' => 'Enter valid asset details.']);
        }

        if ($type === 'ict') {
            if ($assetTag === '') {
                $assetTag = kise_inventory_asset_tag([
                    $textFields['serialNumber'],
                    $textFields['monitorId'],
                    $textFields['monitorSerialNumber'],
                ]);
            }
            $category = $isLaptop === true ? 'Laptop' : ($isLaptop === false ? 'Desktop' : 'ICT equipment');
            $assignedTo = $textFields['assignedTo'] !== '' ? $textFields['assignedTo'] : null;
        } else {
            if (!preg_match('/^[A-Za-z0-9][A-Za-z0-9._\/-]{0,79}$/', $assetTag)) {
                kise_respond(400, ['error' => 'Enter a valid asset tag.']);
            }
            $category = $textFields['category'];
            $assignedTo = null;
            $isLaptop = null;
        }

        $insert = $pdo->prepare(
            "INSERT INTO assets (
                asset_tag, inventory_type, asset_name, category, is_laptop, serial_number, monitor_id,
                monitor_serial_number, location, assigned_to, status, created_by
             ) VALUES (
                :asset_tag, :inventory_type, :name, :category, :is_laptop, :serial_number, :monitor_id,
                :monitor_serial_number, :location, :assigned_to, :status, :created_by
             )"
        );
        $insert->execute([
            'asset_tag' => $assetTag,
            'inventory_type' => $type,
            'name' => $name,
            'category' => $category,
            'is_laptop' => $isLaptop === null ? null : (int) $isLaptop,
            'serial_number' => $textFields['serialNumber'] !== '' ? $textFields['serialNumber'] : null,
            'monitor_id' => $textFields['monitorId'] !== '' ? $textFields['monitorId'] : null,
            'monitor_serial_number' => $textFields['monitorSerialNumber'] !== '' ? $textFields['monitorSerialNumber'] : null,
            'location' => $textFields['location'] !== '' ? $textFields['location'] : null,
            'assigned_to' => $assignedTo,
            'status' => $assignedTo !== null ? 'assigned' : 'in_stock',
            'created_by' => $createdBy,
        ]);

        kise_respond(201, ['asset' => kise_asset_row($pdo, $assetTag, $type)]);
    }

    if ($method === 'PATCH') {
        $payload = kise_read_json();
        $type = kise_asset_type($payload['inventoryType'] ?? null);
        if (!isset($payload['assetTag'], $payload['assignedTo']) || !is_string($payload['assetTag']) || !is_string($payload['assignedTo'])) {
            kise_respond(400, ['error' => 'Enter valid assignment details.']);
        }
        $assetTag = trim($payload['assetTag']);
        $assignedTo = trim($payload['assignedTo']);

        if ($type === null || $assetTag === '' || strlen($assignedTo) > 255) {
            kise_respond(400, ['error' => 'Enter a valid asset and assignee.']);
        }

        if (!kise_asset_row($pdo, $assetTag, $type)) {
            kise_respond(404, ['error' => 'Asset not found.']);
        }

        $update = $pdo->prepare(
            'UPDATE assets SET assigned_to = :assigned_to, status = :status
             WHERE asset_tag = :asset_tag AND inventory_type = :inventory_type'
        );
        $update->execute([
            'assigned_to' => $assignedTo !== '' ? $assignedTo : null,
            'status' => $assignedTo !== '' ? 'assigned' : 'in_stock',
            'asset_tag' => $assetTag,
            'inventory_type' => $type,
        ]);

        kise_respond(200, ['asset' => kise_asset_row($pdo, $assetTag, $type)]);
    }

    header('Allow: GET, POST, PATCH');
    kise_respond(405, ['error' => 'Method not allowed.']);
} catch (PDOException $error) {
    if (($error->errorInfo[1] ?? null) === 1062) {
        kise_respond(409, ['error' => 'An asset with this tag already exists.']);
    }

    error_log('KISE inventory service could not complete an asset request.');
    kise_respond(503, ['error' => 'The inventory service is temporarily unavailable.']);
} catch (Throwable) {
    error_log('KISE inventory service could not complete an asset request.');
    kise_respond(503, ['error' => 'The inventory service is temporarily unavailable.']);
}
