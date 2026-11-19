<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';

kise_require_service_secret();
kise_require_method('GET');
kise_start_session();
$userId = filter_var($_SESSION['user_id'] ?? null, FILTER_VALIDATE_INT);

if (!$userId) {
    kise_respond(401, ['error' => 'Sign-in required.']);
}

try {
    $query = kise_database()->prepare('SELECT id, full_name, email, role FROM users WHERE id = :id AND is_active = 1 LIMIT 1');
    $query->execute(['id' => $userId]);
    $user = $query->fetch();

    if (!$user || !in_array($user['role'], KISE_ALLOWED_ROLES, true)) {
        $_SESSION = [];
        session_destroy();
        kise_respond(401, ['error' => 'Sign-in required.']);
    }

    kise_respond(200, ['user' => kise_public_user($user)]);
} catch (Throwable) {
    error_log('KISE authentication service could not read the current session.');
    kise_respond(503, ['error' => 'The sign-in service is temporarily unavailable.']);
}
