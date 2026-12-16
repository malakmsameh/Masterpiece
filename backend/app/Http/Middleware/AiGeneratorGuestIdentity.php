<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\Response;

class AiGeneratorGuestIdentity
{
    public function handle(Request $request, Closure $next): Response
    {
        $key = (string) config('app.key');
        $cookie = (string) $request->cookie('tabkha_ai_guest', '');
        [$guestId, $signature] = array_pad(explode('.', $cookie, 2), 2, '');
        $valid = $guestId !== '' && preg_match('/^[a-f0-9-]{36}$/i', $guestId)
            && hash_equals(hash_hmac('sha256', $guestId, $key), $signature);
        if (! $valid) $guestId = (string) \Illuminate\Support\Str::uuid();

        $request->attributes->set('ai_guest_key_hash', hash_hmac('sha256', 'guest:'.$guestId, $key));
        $request->attributes->set('ai_ip_key_hash', hash_hmac('sha256', 'ip:'.(string) $request->ip(), $key));
        $request->attributes->set('ai_guest_cookie_needs_refresh', ! $valid);

        $response = $next($request);
        if (! $valid) {
            $response->headers->setCookie(new Cookie(
                'tabkha_ai_guest', $guestId.'.'.hash_hmac('sha256', $guestId, $key),
                now()->addYear(), '/', null, $request->isSecure(), true, false, Cookie::SAMESITE_LAX
            ));
        }
        return $response;
    }
}
