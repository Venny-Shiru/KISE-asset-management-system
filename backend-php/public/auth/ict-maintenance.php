<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';

kise_require_service_secret();

function kise_maintenance_record(PDO $pdo, int $id): ?array
{
    $query = $pdo->prepare(
        "SELECT m.id, a.asset_tag AS assetTag, a.asset_name AS assetName,
            a.assigned_to AS assignedTo, a.location,
            m.schedule_year AS scheduleYear, m.half_year_number AS halfYear,
            m.scheduled_date AS scheduledDate,
            CASE WHEN m.status = 'scheduled' AND m.scheduled_date < CURRENT_DATE() THEN 'overdue' ELSE m.status END AS status,
            m.os_updated AS osUpdated, m.antivirus_status AS antivirusStatus,
            m.other_core_updates AS otherCoreUpdates, m.computer_domain_name AS computerDomainName,
            m.december_2026_maintenance AS decemberMaintenance,
            m.comment, m.obsolete_item AS obsoleteItem, m.completed_at AS completedAt,
            m.updated_at AS updatedAt
         FROM ict_maintenance m
         JOIN assets a ON a.id = m.asset_id
         WHERE m.id = :id AND a.inventory_type = 'ict'
         LIMIT 1"
    );
    $query->execute(['id' => $id]);
    $record = $query->fetch();
    if (!$record) {
        return null;
    }

    $record['id'] = (int) $record['id'];
    $record['scheduleYear'] = (int) $record['scheduleYear'];
    $record['halfYear'] = (int) $record['halfYear'];
    return $record;
}

function kise_maintenance_text(array $payload, string $key, int $maxLength, bool $required = false): ?string
{
    $value = $payload[$key] ?? '';
    if (!is_string($value)) {
        return null;
    }

    $value = trim($value);
    if (($required && $value === '') || strlen($value) > $maxLength) {
        return null;
    }

    return $value;
}

try {
    $pdo = kise_database();
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $query = $pdo->query(
            "SELECT m.id, a.asset_tag AS assetTag, a.asset_name AS assetName,
                a.assigned_to AS assignedTo, a.location,
                m.schedule_year AS scheduleYear, m.half_year_number AS halfYear,
                m.scheduled_date AS scheduledDate,
                CASE WHEN m.status = 'scheduled' AND m.scheduled_date < CURRENT_DATE() THEN 'overdue' ELSE m.status END AS status,
                m.os_updated AS osUpdated, m.antivirus_status AS antivirusStatus,
                m.other_core_updates AS otherCoreUpdates, m.computer_domain_name AS computerDomainName,
                m.december_2026_maintenance AS decemberMaintenance,
                m.comment, m.obsolete_item AS obsoleteItem, m.completed_at AS completedAt,
                m.updated_at AS updatedAt
             FROM ict_maintenance m
             JOIN assets a ON a.id = m.asset_id
             WHERE a.inventory_type = 'ict'
             ORDER BY m.scheduled_date DESC, a.asset_name ASC"
        );
        $records = $query->fetchAll();
        foreach ($records as &$record) {
            $record['id'] = (int) $record['id'];
            $record['scheduleYear'] = (int) $record['scheduleYear'];
            $record['halfYear'] = (int) $record['halfYear'];
        }
        unset($record);

        kise_respond(200, ['maintenance' => $records]);
    }

    if ($method === 'POST') {
        $payload = kise_read_json();
        $assetTag = kise_maintenance_text($payload, 'assetTag', 80, true);
        $scheduledDate = kise_maintenance_text($payload, 'scheduledDate', 10, true);
        $scheduleYear = filter_var($payload['scheduleYear'] ?? null, FILTER_VALIDATE_INT);
        $halfYear = filter_var($payload['halfYear'] ?? null, FILTER_VALIDATE_INT);
        $createdBy = filter_var($payload['createdBy'] ?? null, FILTER_VALIDATE_INT);

        if (
            $assetTag === null
            || !preg_match('/^[A-Za-z0-9][A-Za-z0-9._\/-]{0,79}$/', $assetTag)
            || $scheduledDate === null
            || $scheduleYear === false
            || $scheduleYear < 2000
            || $scheduleYear > 2100
            || $halfYear === false
            || $halfYear < 1
            || $halfYear > 2
            || !$createdBy
        ) {
            kise_respond(400, ['error' => 'Enter a valid ICT asset, half-year period, and scheduled date.']);
        }

        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $scheduledDate);
        $dateErrors = DateTimeImmutable::getLastErrors();
        if (
            !$date
            || ($dateErrors !== false && ($dateErrors['warning_count'] > 0 || $dateErrors['error_count'] > 0))
            || $date->format('Y-m-d') !== $scheduledDate
            || (int) $date->format('Y') !== $scheduleYear
            || ((int) $date->format('n') <= 6 ? 1 : 2) !== $halfYear
        ) {
            kise_respond(400, ['error' => 'The scheduled date must fall within the selected half-year period.']);
        }

        $assetQuery = $pdo->prepare(
            "SELECT id FROM assets
             WHERE asset_tag = :asset_tag AND inventory_type = 'ict' AND status != 'retired'
             LIMIT 1"
        );
        $assetQuery->execute(['asset_tag' => $assetTag]);
        $assetId = $assetQuery->fetchColumn();
        if (!$assetId) {
            kise_respond(404, ['error' => 'Choose an active ICT asset.']);
        }

        $insert = $pdo->prepare(
            "INSERT INTO ict_maintenance (asset_id, schedule_year, half_year_number, scheduled_date, created_by)
             VALUES (:asset_id, :schedule_year, :half_year, :scheduled_date, :created_by)"
        );
        $insert->execute([
            'asset_id' => $assetId,
            'schedule_year' => $scheduleYear,
            'half_year' => $halfYear,
            'scheduled_date' => $scheduledDate,
            'created_by' => $createdBy,
        ]);

        kise_respond(201, ['maintenance' => kise_maintenance_record($pdo, (int) $pdo->lastInsertId())]);
    }

    if ($method === 'PATCH') {
        $payload = kise_read_json();
        $id = filter_var($payload['id'] ?? null, FILTER_VALIDATE_INT);
        $fields = [
            'osUpdated' => kise_maintenance_text($payload, 'osUpdated', 120, true),
            'antivirusStatus' => kise_maintenance_text($payload, 'antivirusStatus', 120, true),
            'otherCoreUpdates' => kise_maintenance_text($payload, 'otherCoreUpdates', 120, true),
            'decemberMaintenance' => kise_maintenance_text($payload, 'decemberMaintenance', 120, true),
            'comment' => kise_maintenance_text($payload, 'comment', 4000),
            'obsoleteItem' => kise_maintenance_text($payload, 'obsoleteItem', 120),
        ];
        $computerDomainName = kise_maintenance_text($payload, 'computerDomainName', 255);

        if (!$id || in_array(null, $fields, true) || $computerDomainName === null) {
            kise_respond(400, ['error' => 'Complete the required maintenance checklist fields.']);
        }

        $record = kise_maintenance_record($pdo, $id);
        if (!$record) {
            kise_respond(404, ['error' => 'Maintenance record not found.']);
        }
        if ($record['status'] === 'completed') {
            kise_respond(409, ['error' => 'This maintenance checklist is already complete.']);
        }

        $update = $pdo->prepare(
            "UPDATE ict_maintenance
             SET status = 'completed', os_updated = :os_updated,
                 antivirus_status = :antivirus_status, other_core_updates = :other_core_updates,
                 computer_domain_name = :computer_domain_name,
                 december_2026_maintenance = :december_maintenance, comment = :comment,
                 obsolete_item = :obsolete_item, completed_at = CURRENT_TIMESTAMP
             WHERE id = :id AND status = 'scheduled'"
        );
        $update->execute([
            'os_updated' => $fields['osUpdated'],
            'antivirus_status' => $fields['antivirusStatus'],
            'other_core_updates' => $fields['otherCoreUpdates'],
            'computer_domain_name' => $computerDomainName !== '' ? $computerDomainName : null,
            'december_maintenance' => $fields['decemberMaintenance'],
            'comment' => $fields['comment'] !== '' ? $fields['comment'] : null,
            'obsolete_item' => $fields['obsoleteItem'] !== '' ? $fields['obsoleteItem'] : null,
            'id' => $id,
        ]);
        if ($update->rowCount() !== 1) {
            kise_respond(409, ['error' => 'This maintenance record has already changed. Refresh and retry.']);
        }

        kise_respond(200, ['maintenance' => kise_maintenance_record($pdo, $id)]);
    }

    header('Allow: GET, POST, PATCH');
    kise_respond(405, ['error' => 'Method not allowed.']);
} catch (PDOException $error) {
    if (($error->errorInfo[1] ?? null) === 1062) {
        kise_respond(409, ['error' => 'This ICT asset already has a maintenance schedule for that half-year period.']);
    }

    error_log('KISE ICT maintenance service could not complete a request.');
    kise_respond(503, ['error' => 'The ICT maintenance service is temporarily unavailable.']);
} catch (Throwable) {
    error_log('KISE ICT maintenance service could not complete a request.');
    kise_respond(503, ['error' => 'The ICT maintenance service is temporarily unavailable.']);
}
