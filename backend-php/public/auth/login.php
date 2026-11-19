<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';

kise_require_service_secret();
kise_require_method('POST');
$payload = kise_read_json();
$email = strtolower(trim((string) ($payload['email'] ?? '')));
$password = (string) ($payload['password'] ?? '');

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 || $password === '' || strlen($password) > 4096) {
    kise_respond(400, ['error' => 'Enter a valid email address and password.']);
}

try {
    $pdo = kise_database();
    $emailHash = hash('sha256', $email);
    $attempts = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE email_hash = :email_hash AND attempted_at >= UTC_TIMESTAMP() - INTERVAL 15 MINUTE');
    $attempts->execute(['email_hash' => $emailHash]);

    if ((int) $attempts->fetchColumn() >= 10) {
        kise_respond(429, ['error' => 'Too many sign-in attempts. Try again later.']);
    }

    $query = $pdo->prepare('SELECT id, full_name, email, password_hash, role FROM users WHERE email = :email AND is_active = 1 LIMIT 1');
    $query->execute(['email' => $email]);
    $user = $query->fetch();

    if (!$user || !password_verify($password, (string) $user['password_hash'])) {
        $recordAttempt = $pdo->prepare('INSERT INTO login_attempts (email_hash) VALUES (:email_hash)');
        $recordAttempt->execute(['email_hash' => $emailHash]);
        kise_respond(401, ['error' => 'The email or password is incorrect.']);
    }

    $clearAttempts = $pdo->prepare('DELETE FROM login_attempts WHERE email_hash = :email_hash');
    $clearAttempts->execute(['email_hash' => $emailHash]);

    if (!in_array($user['role'], KISE_ALLOWED_ROLES, true)) {
        kise_respond(403, ['error' => 'This account does not have an enabled KISE role.']);
    }

    kise_start_session();
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];

    kise_respond(200, ['user' => kise_public_user($user)]);
} catch (Throwable) {
    error_log('KISE authentication service could not complete a sign-in request.');
    kise_respond(503, ['error' => 'The sign-in service is temporarily unavailable.']);
}
