<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

final class WeeklyPlannerAccess
{
    public const FEATURE = 'weekly-ai-meal-planner';
    public const TRIAL = 'Tabkha Weekly Plus Demo Trial';

    public function trialEnabled(): bool
    {
        return (bool) preg_match('/^tabkha_demo_[a-z0-9]{1,32}$/', DB::connection()->getDatabaseName());
    }

    public function activeMemberships(?Carbon $at = null)
    {
        $at ??= now();
        return DB::table('subscriptions as s')
            ->join('subscription_plans as p','p.id','=','s.subscription_plan_id')
            ->join('plan_features as pf','pf.subscription_plan_id','=','p.id')
            ->join('features as f','f.id','=','pf.feature_id')
            ->where('s.status','active')->where('p.is_active',true)
            ->where('f.slug',self::FEATURE)->where('s.start_date','<=',$at)
            ->where(fn ($q) => $q->whereNull('s.end_date')->orWhere('s.end_date','>',$at));
    }

    public function status(User $user, ?Carbon $at = null): array
    {
        $at ??= now();
        $period = $at->copy()->startOfWeek(Carbon::MONDAY);
        $membership = $this->activeMemberships($at)->where('s.user_id',$user->id)
            ->orderByDesc('pf.usage_limit')->first(['p.name','s.end_date','pf.usage_limit']);
        $limit = $membership ? max(1, min(50, (int) ($membership->usage_limit ?? 5))) : 1;
        $used = (int) DB::table('weekly_planner_usage')->where('user_id',$user->id)
            ->where('week_start',$period->toDateString())->value('reserved');
        $trial = $this->trialPlan();
        $canTry = $trial && ! $membership && ! $user->subscriptions()->where('subscription_plan_id',$trial->id)->exists();
        return [
            'tier' => $membership ? 'plus' : 'free', 'limit' => $limit, 'remaining' => max(0,$limit-$used),
            'meals_per_day_max' => $membership ? 3 : 1,
            'week_start' => $period->toDateString(), 'resets_at' => $period->copy()->addWeek()->toIso8601String(),
            'trial_available' => (bool) $canTry, 'ends_at' => $membership?->end_date,
        ];
    }

    public function activateTrial(User $user): array
    {
        abort_unless($trial = $this->trialPlan(), 404);
        return DB::transaction(function () use ($user,$trial) {
            User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            abort_unless($this->status($user)['trial_available'], 409, 'The demo trial is not available for this account.');
            $now = now();
            $user->subscriptions()->create([
                'subscription_plan_id' => $trial->id, 'start_date' => $now,
                'end_date' => $now->copy()->addDays(7), 'status' => 'active',
            ]);
            return $this->status($user);
        });
    }

    public function reserve(User $user, int $mealsPerDay): string
    {
        return DB::transaction(function () use ($user,$mealsPerDay) {
            User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $meta = $this->status($user);
            abort_if($mealsPerDay > $meta['meals_per_day_max'], 403, 'This number of daily suggestions requires Plus.');
            abort_if($meta['remaining'] < 1, 429, 'Your weekly AI allowance has been used.');
            $week = $meta['week_start'];
            DB::table('weekly_planner_usage')->insertOrIgnore(['user_id'=>$user->id,'week_start'=>$week,'reserved'=>0]);
            DB::table('weekly_planner_usage')->where('user_id',$user->id)->where('week_start',$week)->increment('reserved');
            return $week;
        });
    }

    public function release(User $user, string $week): void
    {
        DB::table('weekly_planner_usage')->where('user_id',$user->id)->where('week_start',$week)
            ->where('reserved','>',0)->decrement('reserved');
    }

    private function trialPlan(): ?object
    {
        if (! $this->trialEnabled()) return null;
        return DB::table('subscription_plans')->where('name',self::TRIAL)
            ->where('is_active',true)->where('price',0)->first(['id']);
    }
}
