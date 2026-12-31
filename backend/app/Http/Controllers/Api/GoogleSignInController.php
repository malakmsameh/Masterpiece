<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AccountSecurity;
use Google\Auth\AccessToken;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class GoogleSignInController extends Controller
{
    public function __construct(private AccountSecurity $security, private UserAuthController $auth, private AccessToken $verifier) {}

    public function configuration()
    {
        $id = config('services.google.client_id');
        if (! $id) return response()->json(['configured'=>false]);
        $nonce = Str::random(64);
        Cache::put('google-nonce:'.hash('sha256', $nonce), true, now()->addMinutes(5));
        return response()->json(['configured'=>true,'client_id'=>$id,'nonce'=>$nonce])->header('Cache-Control','no-store');
    }

    public function login(Request $request)
    {
        $id = config('services.google.client_id');
        abort_unless($id, 503, 'Google sign-in is not configured.');
        $data = $request->validate(['credential'=>['required','string','max:14000'], 'nonce'=>['required','alpha_num','size:64']]);
        try {
            $claims = $this->verifier->verify($data['credential'], ['audience'=>$id]);
        } catch (\Throwable) {
            // Do not report identity tokens or provider responses in logs.
            return response()->json(['message'=>'Google verification is temporarily unavailable.'], 503);
        }
        abort_unless(is_array($claims)
            && ($claims['aud'] ?? null) === $id
            && in_array($claims['iss'] ?? null, ['accounts.google.com','https://accounts.google.com'], true)
            && (int)($claims['exp'] ?? 0) > time()
            && ($claims['email_verified'] ?? false) === true
            && is_string($claims['sub'] ?? null) && strlen($claims['sub']) <= 255 && $claims['sub'] !== ''
            && is_string($claims['email'] ?? null) && strlen($claims['email']) <= 255 && filter_var($claims['email'], FILTER_VALIDATE_EMAIL)
            && hash_equals($data['nonce'], (string)($claims['nonce'] ?? '')), 401, 'Google sign-in could not be verified.');
        $key = 'google-nonce:'.hash('sha256', $data['nonce']);
        abort_unless(Cache::lock($key.':lock', 10)->get(fn () => Cache::pull($key)), 401, 'Google sign-in expired. Try again.');
        $subject = $claims['sub'];
        $email = strtolower($claims['email']);
        $user = User::where('google_id', $subject)->first();
        $new = false;
        if (! $user) {
            $user = User::whereRaw('lower(email) = ?', [$email])->first();
            if (! $user) {
                $user = new User();
                $user->forceFill([
                    'name'=>Str::limit(trim((string)($claims['name'] ?? '')) ?: $email, 255, ''),
                    'email'=>$email,'email_verified_at'=>now(),'password'=>Str::random(64),
                    'google_id'=>$subject,'google_only'=>true,'status'=>'active',
                ])->save();
                $new = true;
            }
        }
        abort_unless($user->status === 'active', 403, 'This account is not currently active.');
        abort_if($user->google_id && $user->google_id !== $subject, 409, 'This account uses a different sign-in method.');
        $link = ! $user->google_id;
        if ($link || $this->security->enabled($user)) {
            $challenge = Str::random(64);
            Cache::put('google-challenge:'.hash('sha256', $challenge), ['user'=>$user->id,'subject'=>$subject,'link'=>$link], now()->addMinutes(5));
            return response()->json(['challenge'=>$challenge,'requires_password'=>$link,'requires_two_factor'=>$this->security->enabled($user)])->header('Cache-Control','no-store');
        }
        return $this->auth->signedIn($user, 'google-user', $new);
    }

    public function complete(Request $request)
    {
        abort_unless(config('services.google.client_id'), 503);
        $data = $request->validate([
            'challenge'=>['required','alpha_num','size:64'],
            'password'=>['nullable','string','max:255'], 'code'=>['nullable','string','max:40'],
        ]);
        $key = 'google-challenge:'.hash('sha256',$data['challenge']);
        $result = Cache::lock($key.':lock', 10)->get(function () use ($key, $data) {
            $pending = Cache::get($key);
            abort_unless($pending, 401, 'Google sign-in expired. Try again.');
            $user = User::findOrFail($pending['user']);
            abort_unless($user->status === 'active', 403);
            abort_if($user->google_id && $user->google_id !== $pending['subject'], 409);
            if ($pending['link'] && ! Hash::check($data['password'] ?? '', $user->password)) {
                abort(422, 'The account password is incorrect.');
            }
            abort_unless($this->security->verify($user, $data['code'] ?? null), 422, 'The verification code is incorrect or already used.');
            if ($pending['link']) {
                DB::transaction(function () use ($user, $pending) {
                    $locked = User::lockForUpdate()->findOrFail($user->id);
                    abort_if($locked->google_id && $locked->google_id !== $pending['subject'], 409);
                    $locked->forceFill(['google_id'=>$pending['subject']])->save();
                });
            }
            Cache::forget($key);
            return $this->auth->signedIn($user->fresh(), 'google-user');
        });
        return $result ?: response()->json(['message'=>'Please try again.'], 429);
    }
}
