<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;

final class StripeTestCheckout
{
    public function configured(): bool
    {
        return preg_match('/^tabkha_demo_[a-z0-9]{1,32}$/', DB::connection()->getDatabaseName())
            && preg_match('/^(sk|rk)_test_[A-Za-z0-9]{16,}$/D', (string) config('tabkha_billing.key'))
            && str_starts_with((string) config('tabkha_billing.webhook'), 'whsec_')
            && preg_match('~^http://(?:localhost|127\.0\.0\.1):[0-9]{1,5}$~D', (string) config('tabkha_billing.origin'));
    }

    public function call(string $method, string $path, array $parameters = [], ?string $idempotencyKey = null): array
    {
        abort_unless($this->configured(), 503, 'Stripe sandbox is not configured.');
        $http = Http::withBasicAuth(config('tabkha_billing.key'), '')->asForm()->acceptJson()
            ->withHeaders(['Stripe-Version' => '2025-03-31.basil'])
            ->connectTimeout(4)->timeout(10)->withoutRedirecting();
        if ($idempotencyKey) $http = $http->withHeader('Idempotency-Key', $idempotencyKey);
        if (PHP_OS_FAMILY === 'Windows' && defined('CURLSSLOPT_NATIVE_CA') &&
            !is_readable((string) ini_get('curl.cainfo'))) {
            $http = $http->withOptions(['curl' => [CURLOPT_SSL_OPTIONS => CURLSSLOPT_NATIVE_CA]]);
        }
        try {
            $url = 'https://api.stripe.com/v1/'.$path;
            $response = $method === 'GET' ? $http->get($url, $parameters) : $http->post($url, $parameters);
        } catch (ConnectionException) {
            abort(502, 'The Stripe sandbox could not be reached. Please retry.');
        }
        abort_unless($response->successful() && is_array($response->json()), 502, 'Stripe sandbox could not complete the request.');
        return $response->json();
    }

    public function verifiedEvent(Request $request): array
    {
        abort_unless($this->configured(), 503);
        $body = $request->getContent();
        abort_if(strlen($body) > 262144, 413);
        $header = (string) $request->header('Stripe-Signature');
        abort_if(strlen($header) > 4096, 400);
        $timestamp = null;
        $signatures = [];
        foreach (explode(',', $header) as $pair) {
            [$name, $value] = array_pad(explode('=', trim($pair), 2), 2, '');
            if ($name === 't' && preg_match('/^\d{9,11}$/D', $value)) $timestamp = (int) $value;
            if ($name === 'v1' && preg_match('/^[a-f0-9]{64}$/D', $value)) $signatures[] = $value;
        }
        abort_if(!$timestamp || abs(time() - $timestamp) > 300 || !$signatures, 400);
        $expected = hash_hmac('sha256', $timestamp.'.'.$body, config('tabkha_billing.webhook'));
        abort_unless(collect($signatures)->contains(fn ($signature) => hash_equals($expected,$signature)), 400);
        $event = json_decode($body,true,128);
        abort_unless(is_array($event) && ($event['livemode'] ?? null) === false, 400);
        return $event;
    }

    public function hostedUrl(array $response, string $host): string
    {
        $url = (string) ($response['url'] ?? '');
        $parts = parse_url($url);
        abort_unless(($parts['scheme'] ?? '') === 'https' && ($parts['host'] ?? '') === $host &&
            !isset($parts['user']) && !isset($parts['pass']) && !isset($parts['port']), 502);
        return $url;
    }
}
