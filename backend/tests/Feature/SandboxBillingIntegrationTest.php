<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SandboxBillingIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_sandbox_checkout_verification_grants_plus_only_after_a_paid_test_subscription(): void
    {
        $user=User::factory()->create();
        $other=User::factory()->create();
        $this->actingAs($user,'sanctum')->postJson('/api/user/test-billing/checkout',['plan'=>'monthly'])->assertStatus(503);
        $connection=DB::connection();
        $original=$connection->getDatabaseName();
        $this->assertSame(':memory:',$original);
        // The PDO remains SQLite in memory. Only its reported database name is changed
        // inside this test to exercise the isolated-demo Stripe guard.
        $connection->setDatabaseName('tabkha_demo_test');
        config(['tabkha_billing.key'=>'rkcs_test_DemoOnly1234567890','tabkha_billing.webhook'=>'whsec_demo_only','tabkha_billing.origin'=>'http://127.0.0.1:8096']);
        $attempt=null;
        $paid=false;
        Http::preventStrayRequests();
        Http::fake(function ($request) use (&$attempt,&$paid) {
            if ($request->method()==='POST' && str_ends_with($request->url(),'/checkout/sessions')) {
                $attempt=$request['client_reference_id'];
                return Http::response(['id'=>'cs_test_Demo123','client_reference_id'=>$attempt,'livemode'=>false,
                    'status'=>'open','url'=>'https://checkout.stripe.com/c/pay/cs_test_Demo123']);
            }
            if (str_contains($request->url(),'/checkout/sessions/cs_test_Demo123')) {
                return Http::response(['id'=>'cs_test_Demo123','client_reference_id'=>$attempt,'livemode'=>false,
                    'status'=>'complete','mode'=>'subscription','subscription'=>'sub_Demo123']);
            }
            if (str_contains($request->url(),'/subscriptions/sub_Demo123')) {
                return Http::response(['id'=>'sub_Demo123','customer'=>'cus_Demo123','livemode'=>false,
                    'metadata'=>['tabkha_attempt'=>$attempt],'status'=>'active','latest_invoice'=>['status'=>$paid?'paid':'open'],
                    'items'=>['data'=>[['quantity'=>1,'price'=>['currency'=>'usd','unit_amount'=>299,
                        'recurring'=>['interval'=>'month','interval_count'=>1]],
                        'current_period_start'=>time()-60,'current_period_end'=>time()+86400]]]]);
            }
            return Http::response([],500);
        });
        try {
            config(['tabkha_billing.key'=>'sk_live_ThisMustNeverPass123456']);
            $this->postJson('/api/user/test-billing/checkout',['plan'=>'monthly'])->assertStatus(503);
            config(['tabkha_billing.key'=>'rkcs_test_DemoOnly1234567890']);
            $this->postJson('/api/user/test-billing/checkout',['plan'=>'monthly'])->assertOk()
                ->assertJsonPath('url','https://checkout.stripe.com/c/pay/cs_test_Demo123');
            $this->assertNotNull($attempt);
            $this->actingAs($other,'sanctum')->postJson('/api/user/test-billing/verify',['attempt'=>$attempt])->assertNotFound();
            $this->actingAs($user,'sanctum')->postJson('/api/user/test-billing/verify',['attempt'=>$attempt])
                ->assertOk()->assertJsonPath('status','payment_due')->assertJsonPath('access.tier','free');
            $paid=true;
            $this->postJson('/api/user/test-billing/verify',['attempt'=>$attempt])
                ->assertOk()->assertJsonPath('status','active')->assertJsonPath('access.tier','plus');
            $this->postJson('/api/user/test-billing/verify',['attempt'=>$attempt])->assertOk()->assertJsonPath('access.tier','plus');
            $this->assertDatabaseCount('subscriptions',1);
            $this->getJson('/api/user/food-scans')->assertOk()->assertJsonPath('tier','plus');
            $paid=false;
            $this->postJson('/api/user/test-billing/verify',['attempt'=>$attempt])
                ->assertOk()->assertJsonPath('status','payment_due')->assertJsonPath('access.tier','free');
        } finally {
            $connection->setDatabaseName($original);
        }
    }
}
