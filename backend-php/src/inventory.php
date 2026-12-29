<?php
declare(strict_types=1);

function kise_inventory_asset_tag(array $identifiers): string
{
    foreach ($identifiers as $identifier) {
        if (!is_string($identifier) || trim($identifier) === '') {
            continue;
        }

        $candidate = preg_replace('/[^A-Za-z0-9._\/-]+/', '-', trim($identifier));
        if ($candidate === null) {
            continue;
        }
        $candidate = trim($candidate, '._/-');

        if (
            strlen($candidate) <= 80
            && preg_match('/^[A-Za-z0-9][A-Za-z0-9._\/-]*$/', $candidate)
        ) {
            return $candidate;
        }
    }

    return 'KISE-ICT-' . strtoupper(bin2hex(random_bytes(6)));
}
