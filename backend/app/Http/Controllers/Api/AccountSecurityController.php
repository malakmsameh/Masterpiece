<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AccountSecurity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class AccountSecurityController extends Controller
{
    public function __construct(private AccountSecurity $security) {}
    
    public function status(Request $request)
    {
        $account = $request->user();
        return response()->json([
            'enabled' => $this->security->enabled($account),
            'google_only' => $account instanceof User && $account->google_only,
            'google_linked' => $account instanceof User && filled($account->google_id),
        ])->header('Cache-Control', 'no-store');
    }

    private function token(Request $request): PersonalAccessToken
    {
        $token = $request->user()->currentAccessToken();
        abort_unless($token instanceof PersonalAccessToken, 403);
        return $token;
    }

    private function password(Request $request): void
    {
        $account = $request->user();
        $token = $this->token($request);
        if ($account instanceof User && $account->google_only && $token->name === 'google-user'
            && $token->created_at->greaterThan(now()->subMinutes(10))) return;
        if (! Hash::check((string)$request->input('password', ''), $account->password)) {
            throw ValidationException::withMessages(['password' => ['Confirm your password, or sign in again with Google.']]);
        }
    }

    private function cacheKey(Request $request): string
    {
        return 'factor-setup:'.$request->user()->getTable().':'.$this->token($request)->id;
    }

    public function start(Request $request)
    {
        $request->validate(['password' => ['nullable','string','max:255']]);
        $this->password($request);
        abort_if($this->security->enabled($request->user()), 409, 'Two-factor authentication is already enabled.');
        $secret = $this->security->newSecret();
        Cache::put($this->cacheKey($request), Crypt::encryptString($secret), now()->addMinutes(10));
        return response()->json(['secret' => $secret])->header('Cache-Control', 'no-store');
    }

    public function confirm(Request $request)
    {
        $data = $request->validate(['code' => ['required','digits:6']]);
        $account = $request->user();
        $tokenId = $this->token($request)->id;
        $cacheKey = $this->cacheKey($request);
        $pending = Cache::get($cacheKey);
        abort_unless($pending, 422, 'Setup expired. Start again.');
        $secret = Crypt::decryptString($pending);
        $step = $this->security->step($secret, (string)$data['code']);
        abort_if($step === false, 422, 'The verification code is incorrect.');
        $codes = array_map(fn () => strtoupper(bin2hex(random_bytes(10))), range(1, 8));
        DB::transaction(function () use ($account, $secret, $step, $codes, $tokenId, $cacheKey) {
            $locked = $account->newQuery()->lockForUpdate()->findOrFail($account->id);
            abort_if($this->security->enabled($locked), 409, 'Two-factor authentication is already enabled.');
            abort_unless(Cache::pull($cacheKey), 422, 'Setup expired. Start again.');
            $locked->forceFill([
                'two_factor_secret' => $secret,
                'two_factor_last_step' => $step,
                'two_factor_recovery_codes' => array_map(fn ($code) => hash('sha256', $code), $codes),
            ])->save();
            $this->security->revokeOtherSessions($locked, $tokenId);
        });
        return response()->json(['enabled' => true, 'recovery_codes' => array_map(fn ($code) => implode('-', str_split($code, 5)), $codes)])->header('Cache-Control','no-store');
    }

    public function disable(Request $request)
    {
        $data = $request->validate(['password' => ['nullable','string','max:255'], 'code'=>['required','string','max:40']]);
        $this->password($request);
        $account = $request->user();
        abort_unless($this->security->enabled($account) && $this->security->verify($account, $data['code']), 422, 'The verification code is incorrect or already used.');
        $account->forceFill(['two_factor_secret'=>null,'two_factor_last_step'=>null,'two_factor_recovery_codes'=>null])->save();
        $this->security->revokeOtherSessions($account, $this->token($request)->id);
        return response()->json(['enabled'=>false])->header('Cache-Control','no-store');
    }
}
