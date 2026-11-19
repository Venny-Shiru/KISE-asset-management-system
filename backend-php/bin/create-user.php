<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/bootstrap.php';

if (PHP_SAPI !== 'cli') {
    exit(1);
}

function kise_prompt(string $label): string
{
    fwrite(STDOUT, $label);
    return trim((string) fgets(STDIN));
}

function kise_prompt_hidden_password(): string
{
    $isTerminal = function_exists('stream_isatty')
        ? stream_isatty(STDIN)
        : (function_exists('posix_isatty') && posix_isatty(STDIN));

    if (!$isTerminal || !function_exists('exec')) {
        throw new RuntimeException('Run this account setup in an interactive terminal with echo control enabled.');
    }

    fwrite(STDOUT, 'Password (12+ characters): ');
    $status = 0;
    exec('stty -echo', $output, $status);
    if ($status !== 0) {
        throw new RuntimeException('Could not disable terminal echo for password entry.');
    }

    try {
        return rtrim((string) fgets(STDIN), "\r\n");
    } finally {
        exec('stty echo', $output, $status);
        fwrite(STDOUT, PHP_EOL);
    }
}

try {
    $name = kise_prompt('Full name: ');
    $email = strtolower(kise_prompt('Email: '));
    $role = kise_prompt('Role (admin, store, ict): ');

    if ($name === '' || strlen($name) > 160 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 || !in_array($role, KISE_ALLOWED_ROLES, true)) {
        throw new RuntimeException('Enter a valid name, email address, and role.');
    }

    $password = kise_prompt_hidden_password();
    if (strlen($password) < 12 || strlen($password) > 4096) {
        throw new RuntimeException('Choose a password between 12 and 4096 characters.');
    }

    $statement = kise_database()->prepare('INSERT INTO users (full_name, email, password_hash, role) VALUES (:full_name, :email, :password_hash, :role)');
    $statement->execute([
        'full_name' => $name,
        'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
        'role' => $role,
    ]);

    fwrite(STDOUT, 'KISE account created. The password was not displayed.' . PHP_EOL);
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . PHP_EOL);
    exit(1);
}
