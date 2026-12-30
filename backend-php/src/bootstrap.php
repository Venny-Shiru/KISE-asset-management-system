<?php
declare(strict_types=1);

const KISE_ALLOWED_ROLES = ['admin', 'store', 'ict'];

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');

function kise_respond(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function kise_require_method(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method);
        kise_respond(405, ['error' => 'Method not allowed.']);
    }
}

function kise_read_json(): array
{
    try {
        $payload = json_decode((string) file_get_contents('php://input'), true, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        kise_respond(400, ['error' => 'Invalid request.']);
    }

    if (!is_array($payload)) {
        kise_respond(400, ['error' => 'Invalid request.']);
    }

    return $payload;
}

function kise_database(): PDO
{
    $host = getenv('KISE_DB_HOST') ?: '';
    $port = getenv('KISE_DB_PORT') ?: '3306';
    $database = getenv('KISE_DB_NAME') ?: '';
    $username = getenv('KISE_DB_USER') ?: '';
    $password = getenv('KISE_DB_PASSWORD') ?: '';

    if ($host === '' || $database === '' || $username === '' || !ctype_digit($port)) {
        throw new RuntimeException('Database configuration is incomplete.');
    }

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    $sslCa = getenv('KISE_DB_SSL_CA') ?: '';

    if ($sslCa !== '') {
        if (!is_readable($sslCa)) {
            throw new RuntimeException('Database TLS CA certificate is not readable.');
        }

        $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
        $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
    }

    return new PDO(
        "mysql:host={$host};port={$port};dbname={$database};charset=utf8mb4",
        $username,
        $password,
        $options
    );
}

function kise_require_service_secret(): void
{
    $expected = getenv('KISE_AUTH_SERVICE_SECRET') ?: '';
    $provided = $_SERVER['HTTP_X_KISE_AUTH_SECRET'] ?? '';

    if (strlen($expected) < 32) {
        kise_respond(503, ['error' => 'The sign-in service is not configured.']);
    }

    if ($provided === '' || !hash_equals($expected, $provided)) {
        kise_respond(403, ['error' => 'Request could not be verified.']);
    }
}

function kise_start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    ini_set('session.gc_maxlifetime', (string) (60 * 60 * 8));
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');
    session_name('KISESESSID');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 8,
        'path' => '/',
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function kise_public_user(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'name' => (string) $user['full_name'],
        'email' => (string) $user['email'],
        'role' => (string) $user['role'],
    ];
}
