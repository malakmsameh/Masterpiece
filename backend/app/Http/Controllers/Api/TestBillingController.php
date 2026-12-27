<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\StripeTestCheckout;
use App\Services\WeeklyPlannerAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class TestBillingController extends Controller
{
    public function plans(StripeTestCheckout $stripe)
    {
        return response()->json(['plans'=>config('tabkha_billing.plans'),'configured'=>$stripe->configured(),'currency'=>'USD']);
    }

    public function status(Request $request, StripeTestCheckout $stripe, WeeklyPlannerAccess $access)
    {
        $user = $request->user();
        $entry = DB::table('test_stripe_checkouts')->where('user_id',$user->id)->whereNotNull('stripe_customer')
            ->whereIn('status',['active','payment_due'])->latest()->first();
        return response()->json([
            'access'=>$access->status($user), 'can_manage'=>$stripe->configured() && (bool) $entry,
        ]);
    }

    public function start(Request $request, StripeTestCheckout $stripe)
    {
        abort_unless($stripe->configured(),503,'Stripe sandbox is not configured.');
        $plans = config('tabkha_billing.plans');
        $choice = $request->validate(['plan'=>['required',Rule::in(array_keys($plans))]])['plan'];
        $user = $request->user();
        $attempt = DB::transaction(function () use ($user,$choice,$plans) {
            User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $query = DB::table('test_stripe_checkouts')->where('user_id',$user->id);
            abort_if((clone $query)->whereIn('status',['active','payment_due'])->exists(),409,
                'Manage your existing Stripe subscription instead.');
            $pending = (clone $query)->where('status','pending')->where(fn ($q) => $q->where('expires_at','>',now())->orWhereNotNull('stripe_session'))->latest()->first();
            if ($pending) {
                abort_unless($pending->plan === $choice || Carbon::parse($pending->expires_at)->isPast(),409,'A checkout for another plan is already open. Return to that checkout or wait for it to expire.');
                return $pending;
            }
            $id = (string) Str::uuid();
            $data = ['id'=>$id,'user_id'=>$user->id,'plan'=>$choice,'amount'=>$plans[$choice]['amount'],
                'expires_at'=>now()->addHour()->format('Y-m-d H:i:s'),'status'=>'pending','created_at'=>now(),'updated_at'=>now()];
            DB::table('test_stripe_checkouts')->insert($data);
            return (object) $data;
        });
        if ($attempt->stripe_session ?? null) {
            $session = $stripe->call('GET','checkout/sessions/'.$attempt->stripe_session);
        } else {
            $return = config('tabkha_billing.origin').'/pages/checkout.html';
            $session = $stripe->call('POST','checkout/sessions',[
                'mode'=>'subscription','payment_method_types'=>['card'],
                'line_items'=>[['quantity'=>1,'price_data'=>['currency'=>'usd','unit_amount'=>$attempt->amount,
                    'recurring'=>['interval'=>$plans[$choice]['interval']],
                    'product_data'=>['name'=>$plans[$choice]['name']]]]],
                'success_url'=>$return.'?return=success&attempt='.$attempt->id,
                'cancel_url'=>$return.'?return=cancel&plan='.$choice,
                'client_reference_id'=>$attempt->id,
                'metadata'=>['tabkha_attempt'=>$attempt->id],
                'subscription_data'=>['metadata'=>['tabkha_attempt'=>$attempt->id]],
                'expires_at'=>Carbon::parse($attempt->expires_at)->timestamp,
                'locale'=>'auto',
            ],'tabkha-test-'.$attempt->id);
        }
        abort_unless(($session['livemode'] ?? null) === false && ($session['client_reference_id'] ?? '') === $attempt->id
            && preg_match('/^cs_test_[a-zA-Z0-9]+$/D',$session['id'] ?? ''),502);
        DB::table('test_stripe_checkouts')->where('id',$attempt->id)->update(['stripe_session'=>$session['id'],'updated_at'=>now()]);
        if (($session['status'] ?? '') === 'expired') {
            $this->reconcileSession($stripe,$session);
            abort(409,'The prior Stripe checkout expired. Retry to open a new one.');
        }
        if (($session['status'] ?? '') === 'complete') {
            return response()->json(['return_url'=>'checkout.html?return=success&attempt='.$attempt->id]);
        }
        return response()->json(['url'=>$stripe->hostedUrl($session,'checkout.stripe.com')]);
    }

    public function verify(Request $request, StripeTestCheckout $stripe, WeeklyPlannerAccess $access)
    {
        $id = $request->validate(['attempt'=>['required','uuid']])['attempt'];
        $attempt = DB::table('test_stripe_checkouts')->where('user_id',$request->user()->id)->where('id',$id)->first();
        abort_unless($attempt,404);
        if ($attempt->stripe_session) {
            $session = $stripe->call('GET','checkout/sessions/'.$attempt->stripe_session);
            $this->reconcileSession($stripe,$session);
        }
        return response()->json([
            'status'=>DB::table('test_stripe_checkouts')->where('id',$id)->value('status'),
            'access'=>$access->status($request->user()),
        ]);
    }

    public function portal(Request $request, StripeTestCheckout $stripe)
    {
        $customer = DB::table('test_stripe_checkouts')->where('user_id',$request->user()->id)
            ->whereIn('status',['active','payment_due'])->whereNotNull('stripe_customer')->latest()->value('stripe_customer');
        abort_unless($customer,404);
        $session = $stripe->call('POST','billing_portal/sessions',[
            'customer'=>$customer,'return_url'=>config('tabkha_billing.origin').'/pages/subscribe.html',
        ]);
        return response()->json(['url'=>$stripe->hostedUrl($session,'billing.stripe.com')]);
    }

    public function webhook(Request $request, StripeTestCheckout $stripe)
    {
        $event = $stripe->verifiedEvent($request);
        $object = $event['data']['object'] ?? [];
        $type = $event['type'] ?? '';
        if (in_array($type,['checkout.session.completed','checkout.session.expired'],true)) {
            // Fetch the current Stripe session; replayed events do not regress the subscription.
            $id = $object['id'] ?? '';
            $attempt = $object['client_reference_id'] ?? '';
            if (preg_match('/^cs_test_[a-zA-Z0-9]+$/D',$id) && Str::isUuid($attempt)
                && DB::table('test_stripe_checkouts')->where('id',$attempt)->exists()) {
                $this->reconcileSession($stripe,$stripe->call('GET','checkout/sessions/'.$id));
            }
        } elseif (in_array($type,['customer.subscription.created','customer.subscription.updated','customer.subscription.deleted'],true)) {
            $this->syncSubscription($stripe,$object['metadata']['tabkha_attempt'] ?? '',$object['id'] ?? '');
        } elseif (in_array($type,['invoice.paid','invoice.payment_failed'],true)) {
            $sub = $object['parent']['subscription_details']['subscription'] ?? $object['subscription'] ?? '';
            $attempt = DB::table('test_stripe_checkouts')->where('stripe_subscription',$sub)->value('id');
            if ($attempt) $this->syncSubscription($stripe,$attempt,$sub);
        }
        return response()->noContent();
    }

    private function reconcileSession(StripeTestCheckout $stripe, array $session): void
    {
        $id = $session['client_reference_id'] ?? '';
        if (!Str::isUuid($id) || ($session['livemode'] ?? null) !== false || ($session['mode'] ?? '') !== 'subscription') return;
        $attempt = DB::table('test_stripe_checkouts')->where('id',$id)->first();
        if (!$attempt || ($attempt->stripe_session && ($session['id'] ?? '') !== $attempt->stripe_session)) return;
        if (($session['status'] ?? '') === 'expired') {
            DB::table('test_stripe_checkouts')->where('id',$id)->where('status','pending')->update(['status'=>'expired','updated_at'=>now()]);
        }
        if (($session['status'] ?? '') === 'complete') {
            $this->syncSubscription($stripe,$id,$session['subscription'] ?? '');
        }
    }

    private function syncSubscription(StripeTestCheckout $stripe, string $id, string $subId): void
    {
        if (!Str::isUuid($id) || !preg_match('/^sub_[a-zA-Z0-9]+$/D',$subId)) return;
        DB::transaction(function () use ($stripe,$id,$subId) {
            $attempt = DB::table('test_stripe_checkouts')->where('id',$id)->lockForUpdate()->first();
            if (!$attempt || ($attempt->stripe_subscription && $attempt->stripe_subscription !== $subId)) return;
            // A fresh Stripe read under the attempt lock makes duplicate/out-of-order events harmless.
            $subscription = $stripe->call('GET','subscriptions/'.$subId,['expand'=>['latest_invoice']]);
            $config = config('tabkha_billing.plans.'.$attempt->plan);
            $items = $subscription['items']['data'] ?? [];
            $item = $items[0] ?? [];
            $price = $item['price'] ?? [];
            abort_unless($config && ($subscription['livemode'] ?? null) === false
                && ($subscription['id'] ?? '') === $subId && ($subscription['metadata']['tabkha_attempt'] ?? '') === $id
                && count($items) === 1 && ($item['quantity'] ?? 0) === 1 && ($price['currency'] ?? '') === 'usd'
                && ($price['unit_amount'] ?? 0) === (int) $attempt->amount
                && ($price['recurring']['interval'] ?? '') === $config['interval']
                && ($price['recurring']['interval_count'] ?? 0) === 1
                && preg_match('/^cus_[a-zA-Z0-9]+$/D',$subscription['customer'] ?? ''), 502);
            $state = $subscription['status'] ?? '';
            $start = (int) ($item['current_period_start'] ?? 0);
            $end = (int) ($item['current_period_end'] ?? 0);
            $paid = $state === 'active' && ($subscription['latest_invoice']['status'] ?? '') === 'paid'
                && $start > 0 && $end > time() && $end > $start;
            $status = match (true) {
                $paid => 'active',
                in_array($state,['canceled','incomplete_expired'],true) => 'expired',
                in_array($state,['past_due','unpaid','paused'],true) || $state === 'active' => 'payment_due',
                default => 'pending',
            };
            $local = $attempt->subscription_id;
            if ($paid) {
                $feature = DB::table('features')->where('slug',WeeklyPlannerAccess::FEATURE)->value('id');
                abort_unless($feature,503);
                $plan = DB::table('subscription_plans')->where('name',$config['name'])->where('price',$attempt->amount / 100)
                    ->where('currency','USD')->where('billing_cycle',$config['interval'])->value('id');
                if (!$plan) {
                    // Serialize creating the same local plan across users.
                    DB::table('features')->where('id',$feature)->lockForUpdate()->first();
                    $plan = DB::table('subscription_plans')->where('name',$config['name'])->where('price',$attempt->amount / 100)
                        ->where('currency','USD')->where('billing_cycle',$config['interval'])->lockForUpdate()->value('id');
                    $plan ??= DB::table('subscription_plans')->insertGetId([
                        'name'=>$config['name'],'price'=>$attempt->amount/100,'currency'=>'USD','billing_cycle'=>$config['interval'],
                        'is_active'=>true,'created_at'=>now(),'updated_at'=>now(),
                    ]);
                }
                DB::table('plan_features')->insertOrIgnore([
                    'subscription_plan_id'=>$plan,'feature_id'=>$feature,'usage_limit'=>5,'created_at'=>now(),'updated_at'=>now(),
                ]);
                $values = ['subscription_plan_id'=>$plan,'user_id'=>$attempt->user_id,'status'=>'active',
                    'start_date'=>Carbon::createFromTimestamp($start,config('app.timezone')),
                    'end_date'=>Carbon::createFromTimestamp($end,config('app.timezone')),'updated_at'=>now()];
                if ($local) DB::table('subscriptions')->where('id',$local)->update($values);
                else $local = DB::table('subscriptions')->insertGetId([...$values,'created_at'=>now()]);
            } elseif ($local) {
                DB::table('subscriptions')->where('id',$local)->update(['status'=>'expired','end_date'=>now(),'updated_at'=>now()]);
            }
            DB::table('test_stripe_checkouts')->where('id',$id)->update([
                'stripe_subscription'=>$subId,'stripe_customer'=>$subscription['customer'],
                'subscription_id'=>$local,'status'=>$status,'updated_at'=>now(),
            ]);
        });
    }
}
