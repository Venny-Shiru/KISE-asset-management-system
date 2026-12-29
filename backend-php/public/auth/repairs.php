<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';

kise_require_service_secret();

function kise_repair_record(PDO $pdo, int $id): ?array
{
    $query = $pdo->prepare(
        "SELECT id, CONCAT('REP-', YEAR(created_at), '-', LPAD(id, 6, '0')) AS ticketNumber,
            client_name AS clientName, school_name AS schoolName, phone_number AS phoneNumber,
            asset_tag AS assetTag, issue_type AS issueType, issue_description AS issueDescription,
            source, status, created_at AS createdAt, updated_at AS updatedAt
         FROM repair_tickets
         WHERE id = :id
         LIMIT 1"
    );
    $query->execute(['id' => $id]);
    $record = $query->fetch();
    if (!$record) {
        return null;
    }

    $record['id'] = (int) $record['id'];
    return $record;
}

try {
    $pdo = kise_database();
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $query = $pdo->query(
            "SELECT id, CONCAT('REP-', YEAR(created_at), '-', LPAD(id, 6, '0')) AS ticketNumber,
                client_name AS clientName, school_name AS schoolName, phone_number AS phoneNumber,
                asset_tag AS assetTag, issue_type AS issueType, issue_description AS issueDescription,
                source, status, created_at AS createdAt, updated_at AS updatedAt
             FROM repair_tickets
             ORDER BY created_at DESC, id DESC"
        );
        $repairs = $query->fetchAll();
        foreach ($repairs as &$repair) {
            $repair['id'] = (int) $repair['id'];
        }
        unset($repair);

        kise_respond(200, ['repairs' => $repairs]);
    }

    if ($method === 'PATCH') {
        $payload = kise_read_json();
        $id = filter_var($payload['id'] ?? null, FILTER_VALIDATE_INT);
        $updatedBy = filter_var($payload['updatedBy'] ?? null, FILTER_VALIDATE_INT);
        $status = $payload['status'] ?? null;
        $allowedStatuses = ['submitted', 'assessment', 'awaiting_parts', 'in_repair', 'completed'];

        if (!$id || !$updatedBy || !is_string($status) || !in_array($status, $allowedStatuses, true)) {
            kise_respond(400, ['error' => 'Choose a valid repair ticket status.']);
        }

        if (!kise_repair_record($pdo, $id)) {
            kise_respond(404, ['error' => 'Repair ticket not found.']);
        }

        $update = $pdo->prepare(
            'UPDATE repair_tickets SET status = :status, updated_by = :updated_by WHERE id = :id'
        );
        $update->execute([
            'status' => $status,
            'updated_by' => $updatedBy,
            'id' => $id,
        ]);

        kise_respond(200, ['repair' => kise_repair_record($pdo, $id)]);
    }

    header('Allow: GET, PATCH');
    kise_respond(405, ['error' => 'Method not allowed.']);
} catch (Throwable) {
    error_log('KISE repair service could not complete a request.');
    kise_respond(503, ['error' => 'The repair service is temporarily unavailable.']);
}
