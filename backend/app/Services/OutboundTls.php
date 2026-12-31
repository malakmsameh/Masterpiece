<?php

namespace App\Services;

class OutboundTls
{
    public static function options(): array
    {
        // Use the Windows trust store when Wamp's CA file is unavailable.
        // TLS certificate validation remains enabled.
        return PHP_OS_FAMILY === 'Windows' && defined('CURLSSLOPT_NATIVE_CA')
            && ! is_readable((string) ini_get('curl.cainfo'))
            ? ['curl' => [CURLOPT_SSL_OPTIONS => CURLSSLOPT_NATIVE_CA]]
            : [];
    }
}
