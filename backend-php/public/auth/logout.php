<?php
declare(strict_types=1);

require_once __DIR__ . '/../../src/bootstrap.php';

kise_require_service_secret();
kise_require_method('POST');
kise_start_session();
$_SESSION = [];
$params = session_get_cookie_params();
setcookie(session_name(), '', [
    'expires' => time() - 42000,
    'path' => $params['path'] ?: '/',
    'secure' => true,
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_destroy();

kise_respond(200, ['message' => 'Signed out.']);
