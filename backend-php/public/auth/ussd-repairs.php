<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';

kise_require_service_secret();
kise_require_method('POST');

function kise_ussd_reply(string $message, bool $continue = false, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    echo ($continue ? 'CON ' : 'END ') . $message;
    exit;
}

function kise_ussd_text(array $parts, int $index, int $maxLength): ?string
{
    $value = trim((string) ($parts[$index] ?? ''));
    if ($value === '' || strlen($value) > $maxLength || preg_match('/[\x00-\x1F\x7F]/', $value)) {
        return null;
    }
    return $value;
}

function kise_ussd_existing_ticket(PDO $pdo, string $sessionId, string $phoneNumber): ?string
{
    $query = $pdo->prepare(
        "SELECT id, phone_number AS phoneNumber,
            CONCAT('REP-', YEAR(created_at), '-', LPAD(id, 6, '0')) AS ticketNumber
         FROM repair_tickets
         WHERE ussd_session_id = :session_id
         LIMIT 1"
    );
    $query->execute(['session_id' => $sessionId]);
    $record = $query->fetch();
    if (!$record || !hash_equals((string) $record['phoneNumber'], $phoneNumber)) {
        return null;
    }
    return (string) $record['ticketNumber'];
}

try {
    $payload = kise_read_json();
    $sessionId = $payload['sessionId'] ?? null;
    $phoneNumber = $payload['phoneNumber'] ?? null;
    $text = $payload['text'] ?? null;

    if (
        !is_string($sessionId) || trim($sessionId) === '' || strlen($sessionId) > 128
        || !is_string($phoneNumber) || !is_string($text) || strlen($text) > 1500
        || (is_string($sessionId) && preg_match('/[\x00-\x1F\x7F]/', $sessionId))
    ) {
        kise_ussd_reply('Invalid request. Please restart the repair report.');
    }

    $sessionId = trim($sessionId);
    $phoneNumber = preg_replace('/[\s-]+/', '', trim($phoneNumber)) ?? '';
    $text = trim($text);
    if (!preg_match('/^\+?[0-9]{7,20}$/', $phoneNumber)) {
        kise_ussd_reply('We could not verify your phone number. Please contact KISE support.');
    }

    $parts = $text === '' ? [] : explode('*', $text);
    $issueTypes = [
        '1' => 'Not working',
        '2' => 'Physical damage',
        '3' => 'Software or settings',
        '4' => 'Other',
    ];

    if (count($parts) === 0) {
        kise_ussd_reply('KISE repair reporting. Enter the client name.', true);
    }
    if (count($parts) === 1) {
        if (kise_ussd_text($parts, 0, 160) === null) {
            kise_ussd_reply('Invalid client name. Restart and try again.');
        }
        kise_ussd_reply('Enter the school or institution name.', true);
    }
    if (count($parts) === 2) {
        if (kise_ussd_text($parts, 1, 255) === null) {
            kise_ussd_reply('Invalid school name. Restart and try again.');
        }
        kise_ussd_reply('Enter the asset ID, or enter 0 if unknown.', true);
    }
    if (count($parts) === 3) {
        $assetTag = trim($parts[2]);
        if ($assetTag === '' || strlen($assetTag) > 80 || preg_match('/[\x00-\x1F\x7F]/', $assetTag)) {
            kise_ussd_reply('Invalid asset ID. Restart and try again.');
        }
        kise_ussd_reply("Choose the problem type:\n1. Not working\n2. Physical damage\n3. Software or settings\n4. Other", true);
    }
    if (count($parts) === 4) {
        if (!isset($issueTypes[trim($parts[3])])) {
            kise_ussd_reply('Choose 1, 2, 3, or 4. Restart and try again.');
        }
        kise_ussd_reply('Briefly describe the problem.', true);
    }
    if (count($parts) === 5) {
        if (kise_ussd_text($parts, 4, 1000) === null) {
            kise_ussd_reply('Enter a problem description under 1000 characters. Restart and try again.');
        }
        kise_ussd_reply('Submit this repair report?\n1. Submit\n2. Cancel', true);
    }
    if (count($parts) !== 6) {
        kise_ussd_reply('Invalid repair report. Restart and try again.');
    }

    if (trim($parts[5]) === '2') {
        kise_ussd_reply('Repair report cancelled.');
    }
    if (trim($parts[5]) !== '1') {
        kise_ussd_reply('Choose 1 to submit or 2 to cancel. Restart and try again.');
    }

    $clientName = kise_ussd_text($parts, 0, 160);
    $schoolName = kise_ussd_text($parts, 1, 255);
    $assetTagInput = trim($parts[2]);
    $issueType = $issueTypes[trim($parts[3])] ?? null;
    $issueDescription = kise_ussd_text($parts, 4, 1000);
    if ($clientName === null || $schoolName === null || $issueType === null || $issueDescription === null) {
        kise_ussd_reply('Repair report details are invalid. Restart and try again.');
    }

    $pdo = kise_database();
    $existingTicket = kise_ussd_existing_ticket($pdo, $sessionId, $phoneNumber);
    if ($existingTicket !== null) {
        kise_ussd_reply("This report was already received. Ticket {$existingTicket}.");
    }

    $insert = $pdo->prepare(
        "INSERT INTO repair_tickets (
            client_name, school_name, phone_number, asset_tag, issue_type,
            issue_description, ussd_session_id
         ) VALUES (
            :client_name, :school_name, :phone_number, :asset_tag, :issue_type,
            :issue_description, :session_id
         )"
    );
    try {
        $insert->execute([
            'client_name' => $clientName,
            'school_name' => $schoolName,
            'phone_number' => $phoneNumber,
            'asset_tag' => $assetTagInput === '0' ? null : $assetTagInput,
            'issue_type' => $issueType,
            'issue_description' => $issueDescription,
            'session_id' => $sessionId,
        ]);
        $ticketId = (int) $pdo->lastInsertId();
    } catch (PDOException $error) {
        if (($error->errorInfo[1] ?? null) !== 1062) {
            throw $error;
        }
        $existingTicket = kise_ussd_existing_ticket($pdo, $sessionId, $phoneNumber);
        if ($existingTicket === null) {
            kise_ussd_reply('The report could not be verified. Please restart and try again.');
        }
        kise_ussd_reply("This report was already received. Ticket {$existingTicket}.");
    }

    $ticketQuery = $pdo->prepare(
        "SELECT CONCAT('REP-', YEAR(created_at), '-', LPAD(id, 6, '0'))
         FROM repair_tickets
         WHERE id = :id"
    );
    $ticketQuery->execute(['id' => $ticketId]);
    $ticketNumber = $ticketQuery->fetchColumn();
    if (!is_string($ticketNumber)) {
        throw new RuntimeException('The submitted repair ticket could not be retrieved.');
    }
    kise_ussd_reply("Thank you. Repair report received. Ticket {$ticketNumber}.");
} catch (Throwable) {
    error_log('KISE USSD repair submission could not be completed.');
    kise_ussd_reply('The repair service is temporarily unavailable. Please try again later.', false, 503);
}
