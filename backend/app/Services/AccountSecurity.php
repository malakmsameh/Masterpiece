<?php

namespace App\Services;

use App\Models\Admin;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use PragmaRX\Google2FA\Google2FA;

class AccountSecurity
{
    public function __construct(private Google2FA $totp) {}

    public function enabled(User|Admin $account): bool
    {
        return filled($account->two_factor_secret);
    }

    public function newSecret(): string
    {
        return $this->totp->generateSecretKey(32);
    }

    public function step(string $secret, string $code, int $last = 0): int|false
    {
        if (! preg_match('/^[0-9]{6}$/D', $code)) {
            return false;
        }
        return $this->totp->verifyKeyNewer($secret, $code, $last, 1);
    }

    public function verify(User|Admin $account, ?string $code): bool
    {
        if (! $this->enabled($account)) {
            return true;
        }
        $key = 'factor:'.$account->getTable().':'.$account->id;
        if (RateLimiter::tooManyAttempts($key, 5)) {
            return false;
        }
        RateLimiter::hit($key, 60);
        $valid = DB::transaction(function () use ($account, $code) {
            $locked = $account->newQuery()->lockForUpdate()->findOrFail($account->id);
            if (! $this->enabled($locked)) return false;
            $value = strtoupper(trim($code ?? ''));
            $step = $this->step($locked->two_factor_secret, $value, $locked->two_factor_last_step ?? 0);
            if ($step !== false) {
                $locked->forceFill(['two_factor_last_step' => $step])->save();
                return true;
            }
            $codes = $locked->two_factor_recovery_codes ?? [];
            $hash = hash('sha256', str_replace('-', '', $value));
            foreach ($codes as $index => $stored) {
                if (hash_equals($stored, $hash)) {
                    unset($codes[$index]);
                    $locked->forceFill(['two_factor_recovery_codes' => array_values($codes)])->save();
                    return true;
                }
            }
            return false;
        });
        if ($valid) RateLimiter::clear($key);
        return $valid;
    }

    public function revokeOtherSessions(User|Admin $account, int $tokenId): void
    {
        $account->tokens()->where('id', '<>', $tokenId)->delete();
        if ($account instanceof User) {
            // Old web-cookie sessions must not bypass the new second factor.
            $account->setRememberToken(null);
            $account->save();
            if (config('session.driver') === 'database') {
                DB::table(config('session.table'))->where('user_id', $account->id)->delete();
            }
        }
    }
}
