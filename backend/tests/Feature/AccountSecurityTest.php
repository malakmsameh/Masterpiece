<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\User;
use App\Services\AccountSecurity;
use Google\Auth\AccessToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

class AccountSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_and_admin_two_factor_enrollment_login_and_one_time_recovery(): void
    {
        foreach ([User::factory()->create(), Admin::factory()->create()] as $account) {
            $admin = $account instanceof Admin;
            $endpoint = $admin ? '/api/admin/two-factor' : '/api/user/two-factor';
            $login = $admin ? '/api/admin/login' : '/api/login';
            $tokenField = $admin ? 'access_token' : 'token';
            $token = $account->createToken($admin ? 'admin-dashboard' : 'sahtein-user', $admin ? ['admin'] : ['*'])->plainTextToken;
            $old = $account->createToken('old')->plainTextToken;
            $this->withToken($token)->getJson($endpoint)->assertOk()->assertJsonPath('enabled',false);
            $this->postJson($endpoint.'/start',['password'=>'wrong'])->assertUnprocessable();
            $secret = $this->postJson($endpoint.'/start',['password'=>'password'])->assertOk()->json('secret');
            $this->assertNull($account->fresh()->two_factor_secret);
            $code = (new Google2FA)->getCurrentOtp($secret);
            $recovery = $this->postJson($endpoint.'/confirm',['code'=>$code])->assertOk()->assertJsonPath('enabled',true)->json('recovery_codes');
            $this->assertCount(8,$recovery);
            $this->assertNotSame($secret,DB::table($account->getTable())->where('id',$account->id)->value('two_factor_secret'));
            $this->assertArrayNotHasKey('two_factor_secret',$account->fresh()->toArray());
            $this->assertSame(1,$account->tokens()->count());
            $this->app['auth']->forgetGuards();
            $this->withToken($old)->getJson($endpoint)->assertUnauthorized();
            $this->app['auth']->forgetGuards();
            $this->withHeaders(['Authorization'=>'']);
            $credentials=['email'=>$account->email,'password'=>'password'];
            $this->postJson($login,$credentials)->assertOk()->assertJsonPath('requires_two_factor',true)->assertJsonMissingPath($tokenField);
            $this->postJson($login,$credentials+['code'=>$code])->assertUnprocessable()->assertJsonMissingPath($tokenField);
            $result=$this->postJson($login,$credentials+['code'=>$recovery[0]])->assertOk();
            $newToken=$result->json($tokenField);
            $this->assertNotEmpty($newToken);
            $this->postJson($login,$credentials+['code'=>$recovery[0]])->assertUnprocessable();
            $this->app['auth']->forgetGuards();
            $this->withToken($newToken)->deleteJson($endpoint,['password'=>'password','code'=>$recovery[1]])->assertOk()->assertJsonPath('enabled',false);
            $this->assertNull($account->fresh()->two_factor_secret);
            $this->app['auth']->forgetGuards();
            $this->withHeaders(['Authorization'=>'']);
        }
    }

    public function test_google_is_disabled_without_configuration_and_cannot_link_by_email_alone(): void
    {
        config(['services.google.client_id'=>null]);
        $this->getJson('/api/login/google/config')->assertOk()->assertJsonPath('configured',false);
        config(['services.google.client_id'=>'demo-client.apps.googleusercontent.com']);
        $user=User::factory()->create();
        $nonce=$this->getJson('/api/login/google/config')->assertOk()->json('nonce');
        $claims=['sub'=>'synthetic-google-sub','email'=>$user->email,'email_verified'=>true,'name'=>'Demo user','nonce'=>$nonce,'exp'=>time()+300,'aud'=>config('services.google.client_id'),'iss'=>'https://accounts.google.com'];
        $this->mock(AccessToken::class,fn ($mock)=>$mock->shouldReceive('verify')->andReturn($claims));
        $start=$this->postJson('/api/login/google',['credential'=>'signed-token-mock','nonce'=>$nonce])->assertOk()->assertJsonPath('requires_password',true)->assertJsonMissingPath('token');
        $challenge=$start->json('challenge');
        $this->assertNull($user->fresh()->google_id);
        $this->postJson('/api/login/google/complete',['challenge'=>$challenge,'password'=>'wrong'])->assertUnprocessable();
        $this->postJson('/api/login/google/complete',['challenge'=>$challenge,'password'=>'password'])->assertOk()->assertJsonStructure(['token']);
        $this->assertSame('synthetic-google-sub',$user->fresh()->google_id);
        $this->postJson('/api/login/google/complete',['challenge'=>$challenge,'password'=>'password'])->assertUnauthorized();
        $this->postJson('/api/login/google',['credential'=>'signed-token-mock','nonce'=>$nonce])->assertUnauthorized();
    }

    public function test_google_sign_up_and_rejects_unverified_claims(): void
    {
        config(['services.google.client_id'=>'demo-client.apps.googleusercontent.com']);
        $nonce=$this->getJson('/api/login/google/config')->json('nonce');
        $claims=['sub'=>'new-google-id','email'=>'google-demo@example.test','email_verified'=>false,'name'=>'Google Demo','nonce'=>$nonce,'exp'=>time()+300,'aud'=>config('services.google.client_id'),'iss'=>'https://accounts.google.com'];
        $mock=$this->mock(AccessToken::class);
        $mock->shouldReceive('verify')->once()->andReturn($claims);
        $mock->shouldReceive('verify')->once()->andReturn(array_merge($claims,['email_verified'=>true]));
        $this->postJson('/api/login/google',['credential'=>'token-mock','nonce'=>$nonce])->assertUnauthorized();
        $this->assertDatabaseMissing('users',['email'=>$claims['email']]);
        $this->postJson('/api/login/google',['credential'=>'token-mock','nonce'=>$nonce])->assertOk()->assertJsonPath('new_account',true)->assertJsonStructure(['token']);
        $this->assertDatabaseHas('users',['google_id'=>'new-google-id','google_only'=>true]);
    }
    public function test_google_library_checks_the_actual_jwt_signature_and_audience(): void
    {
        $key = \phpseclib4\Crypt\RSA::createKey(2048)->withPadding(\phpseclib4\Crypt\RSA::SIGNATURE_PKCS1)->withHash('sha256');
        $encode = fn ($value) => rtrim(strtr(base64_encode($value),'+/','-_'),'=');
        $jwks = $key->getPublicKey()->toString('JWK',['alg'=>'RS256','kid'=>'test-cert']);
        $verifier = new AccessToken(fn () => new \GuzzleHttp\Psr7\Response(200,['Cache-Control'=>'max-age=60'],$jwks));
        $audience = 'test-client.apps.googleusercontent.com';
        $claims = ['iss'=>'https://accounts.google.com','aud'=>$audience,'sub'=>'test-id','exp'=>time()+60,'iat'=>time()];
        $data = $encode(json_encode(['alg'=>'RS256','kid'=>'test-cert'])).'.'.$encode(json_encode($claims));
        $token = $data.'.'.$encode($key->sign($data));
        $this->assertSame('test-id',$verifier->verify($token,['audience'=>$audience])['sub']);
        $this->assertFalse($verifier->verify($token,['audience'=>'other-client']));
        $parts = explode('.',$token);
        $parts[1] = $encode(json_encode(array_merge($claims,['sub'=>'forged'])));
        $this->assertFalse($verifier->verify(implode('.',$parts),['audience'=>$audience]));
    }
}
