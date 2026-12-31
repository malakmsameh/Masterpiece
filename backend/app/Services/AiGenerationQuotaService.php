<?php

namespace App\Services;

use App\Models\AiGenerationUsage;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class AiGenerationQuotaService
{
    public function identity(Request $request): array
    {
        if (! $request->attributes->has('ai_generator_authenticated_user')) {
            $request->attributes->set('ai_generator_authenticated_user', Auth::guard('sanctum')->user());
        }
        $user = $request->attributes->get('ai_generator_authenticated_user');
        if ($user instanceof User && $user->status !== 'inactive') {
            $premiumLimit = $this->activePlanLimit($user->id);
            $baseLimit = (int) config('ai.generator.free_daily_limit');
            return ['user' => $user, 'guest_key' => null, 'ip_key' => $request->attributes->get('ai_ip_key_hash'),
                'tier' => $premiumLimit === null ? 'free' : 'premium', 'limit' => max($baseLimit, $premiumLimit ?? 0)];
        }

        return ['user' => null, 'guest_key' => $request->attributes->get('ai_guest_key_hash'), 'ip_key' => $request->attributes->get('ai_ip_key_hash'),
            'tier' => 'guest', 'limit' => (int) config('ai.generator.guest_daily_limit')];
    }

    public function usage(Request $request, string $scope = '', ?int $limit = null): array
    {
        $identity = $this->identity($request);
        $key = $this->quotaKey($identity, $scope);
        $identity['limit'] = $limit ?? $identity['limit'];
        $used = (int) (DB::table('ai_generation_quota_counters')->where('quota_key', $key)->where('quota_date', now()->toDateString())->value('reserved_count') ?? 0);

        return [...$identity, 'used' => $used, 'remaining' => max(0, $identity['limit'] - $used), 'resets_at' => now()->endOfDay()->toIso8601String()];
    }

    /** Reserve all applicable daily quotas atomically before calling the provider. */
    public function reserve(Request $request, string $scope = '', ?int $limit = null): string
    {
        $identity = $this->identity($request);
        $quotaKeys = [[$this->quotaKey($identity, $scope), $limit ?? $identity['limit'], 'quota']];
        if (! $identity['user']) $quotaKeys[] = [$this->hashedKey('guest-ip-quota:'.(string) $identity['ip_key']), (int) config('ai.generator.guest_ip_daily_limit'), 'guest_ip'];
        usort($quotaKeys, fn ($a, $b) => strcmp($a[0], $b[0]));
        $date = now()->toDateString();

        try {
            DB::transaction(function () use ($quotaKeys, $date): void {
                foreach ($quotaKeys as [$key, $limit, $kind]) {
                    DB::table('ai_generation_quota_counters')->insertOrIgnore(['quota_key' => $key, 'quota_date' => $date, 'reserved_count' => 0, 'created_at' => now(), 'updated_at' => now()]);
                    $counter = DB::table('ai_generation_quota_counters')->where('quota_key', $key)->where('quota_date', $date)->lockForUpdate()->first();
                    if ((int) $counter->reserved_count >= $limit) throw new RuntimeException('ai_generation_'.$kind.'_reached');
                    DB::table('ai_generation_quota_counters')->where('id', $counter->id)->increment('reserved_count', 1, ['updated_at' => now()]);
                }
            });
        } catch (RuntimeException $exception) {
            if (in_array($exception->getMessage(), ['ai_generation_quota_reached', 'ai_generation_guest_ip_reached'], true)) return $exception->getMessage() === 'ai_generation_guest_ip_reached' ? 'guest_ip' : 'quota';
            throw $exception;
        }

        return 'reserved';
    }

    /** Provider failures are tracked but do not consume the account/guest allowance. */
    public function releaseGenerationAllowance(Request $request, string $scope = ''): void
    {
        $identity = $this->identity($request);
        $keys = [$this->quotaKey($identity, $scope)];
        if (! $identity['user']) $keys[] = $this->hashedKey('guest-ip-quota:'.(string) $identity['ip_key']);

        foreach ($keys as $key) {
            DB::table('ai_generation_quota_counters')->where('quota_key', $key)->where('quota_date', now()->toDateString())
                ->where('reserved_count', '>', 0)->decrement('reserved_count', 1, ['updated_at' => now()]);
        }
    }

    public function record(Request $request, string $mode, string $status, array $provider = []): void
    {
        $identity = $this->identity($request);
        AiGenerationUsage::query()->create([
            'user_id' => $identity['user']?->id,
            'guest_key_hash' => $identity['guest_key'],
            'ip_key_hash' => $identity['ip_key'],
            'mode' => $mode,
            'status' => $status,
            'provider' => $provider['provider'] ?? null,
            'model' => $provider['model'] ?? null,
            'prompt_tokens' => $provider['prompt_tokens'] ?? null,
            'completion_tokens' => $provider['completion_tokens'] ?? null,
            'total_tokens' => $provider['total_tokens'] ?? null,
            'estimated_cost' => $provider['estimated_cost'] ?? null,
            'failure_code' => $provider['failure_code'] ?? null,
        ]);
    }

    private function activePlanLimit(int $userId): ?int
    {
        $subscription = DB::table('subscriptions')->join('subscription_plans', 'subscription_plans.id', '=', 'subscriptions.subscription_plan_id')
            ->where('subscriptions.user_id', $userId)->where('subscriptions.status', 'active')->where('subscriptions.start_date', '<=', now())
            ->where(fn ($q) => $q->whereNull('subscriptions.end_date')->orWhere('subscriptions.end_date', '>', now()))
            ->where('subscription_plans.is_active', true)->orderByDesc('subscriptions.end_date')->select('subscriptions.subscription_plan_id')->first();
        if (! $subscription) return null;

        $features = DB::table('plan_features')->join('features', 'features.id', '=', 'plan_features.feature_id')
            ->where('plan_features.subscription_plan_id', $subscription->subscription_plan_id)
            ->whereIn('features.slug', ['ai_recipe_generator', 'ai-recipe-generator', 'ai-generator', 'ai_generator'])
            ->select('plan_features.usage_limit')->get();

        if ($features->isEmpty()) return null;
        $explicitLimits = $features->pluck('usage_limit')->filter(fn ($value) => $value !== null)->map(fn ($value) => (int) $value);
        return $explicitLimits->isEmpty() ? (int) config('ai.generator.premium_daily_limit') : max($explicitLimits->all());
    }

    private function quotaKey(array $identity, string $scope = ''): string
    {
        $prefix = $scope === '' ? '' : $scope.':';
        return $identity['user'] ? $this->hashedKey($prefix.'user-quota:'.$identity['user']->id) : $this->hashedKey($prefix.'guest-quota:'.$identity['guest_key']);
    }

    private function hashedKey(string $value): string
    {
        return hash_hmac('sha256', $value, (string) config('app.key'));
    }
}
