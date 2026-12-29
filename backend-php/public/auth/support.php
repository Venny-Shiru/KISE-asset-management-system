<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';

kise_require_service_secret();

function kise_support_record(PDO $pdo, int $id): ?array
{
    $query = $pdo->prepare(
        "SELECT request.id,
            CONCAT('KISE-', CASE request.request_type WHEN 'ticket' THEN 'TIC' ELSE 'FEE' END,
                '-', YEAR(request.created_at), '-', LPAD(request.id, 6, '0')) AS reference,
            request.request_type AS requestType, request.subject, request.request_message AS message,
            request.status, request.created_at AS createdAt, request.updated_at AS updatedAt,
            COALESCE(user.full_name, 'Former user') AS submittedBy, user.email AS submittedByEmail
         FROM support_requests AS request
         LEFT JOIN users AS user ON user.id = request.created_by
         WHERE request.id = :id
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
            "SELECT request.id,
                CONCAT('KISE-', CASE request.request_type WHEN 'ticket' THEN 'TIC' ELSE 'FEE' END,
                    '-', YEAR(request.created_at), '-', LPAD(request.id, 6, '0')) AS reference,
                request.request_type AS requestType, request.subject, request.request_message AS message,
                request.status, request.created_at AS createdAt, request.updated_at AS updatedAt,
                COALESCE(user.full_name, 'Former user') AS submittedBy, user.email AS submittedByEmail
             FROM support_requests AS request
             LEFT JOIN users AS user ON user.id = request.created_by
             ORDER BY request.created_at DESC, request.id DESC"
        );
        $requests = $query->fetchAll();
        foreach ($requests as &$request) {
            $request['id'] = (int) $request['id'];
        }
        unset($request);

        kise_respond(200, ['requests' => $requests]);
    }

    if ($method === 'POST') {
        $payload = kise_read_json();
        $requestType = $payload['requestType'] ?? null;
        $subject = is_string($payload['subject'] ?? null) ? trim($payload['subject']) : '';
        $message = is_string($payload['message'] ?? null) ? trim($payload['message']) : '';
        $createdBy = filter_var($payload['createdBy'] ?? null, FILTER_VALIDATE_INT);

        if (!is_string($requestType) || !in_array($requestType, ['ticket', 'feedback'], true)
            || strlen($subject) < 3 || strlen($subject) > 720
            || strlen($message) < 10 || strlen($message) > 20000
            || !$createdBy) {
            kise_respond(400, ['error' => 'Enter a valid support request.']);
        }

        $insert = $pdo->prepare(
            'INSERT INTO support_requests (request_type, subject, request_message, created_by)
             VALUES (:request_type, :subject, :request_message, :created_by)'
        );
        $insert->execute([
            'request_type' => $requestType,
            'subject' => $subject,
            'request_message' => $message,
            'created_by' => $createdBy,
        ]);
        $id = (int) $pdo->lastInsertId();

        kise_respond(201, ['request' => kise_support_record($pdo, $id)]);
    }

    if ($method === 'PATCH') {
        $payload = kise_read_json();
        $id = filter_var($payload['id'] ?? null, FILTER_VALIDATE_INT);
        $updatedBy = filter_var($payload['updatedBy'] ?? null, FILTER_VALIDATE_INT);
        $status = $payload['status'] ?? null;
        $allowedStatuses = ['open', 'in_progress', 'resolved'];

        if (!$id || !$updatedBy || !is_string($status) || !in_array($status, $allowedStatuses, true)) {
            kise_respond(400, ['error' => 'Choose a valid support request status.']);
        }

        if (!kise_support_record($pdo, $id)) {
            kise_respond(404, ['error' => 'Support request not found.']);
        }

        $update = $pdo->prepare(
            'UPDATE support_requests SET status = :status, updated_by = :updated_by WHERE id = :id'
        );
        $update->execute([
            'status' => $status,
            'updated_by' => $updatedBy,
            'id' => $id,
        ]);

        kise_respond(200, ['request' => kise_support_record($pdo, $id)]);
    }

    header('Allow: GET, POST, PATCH');
    kise_respond(405, ['error' => 'Method not allowed.']);
} catch (Throwable) {
    error_log('KISE support service could not complete a request.');
    kise_respond(503, ['error' => 'The support service is temporarily unavailable.']);
}
