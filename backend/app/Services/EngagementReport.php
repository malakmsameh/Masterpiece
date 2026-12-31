<?php

namespace App\Services;

use App\Models\User;
use App\Support\TabkhaDemo;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class EngagementReport
{
    public function build(int $days, WeeklyPlannerAccess $access): array
    {
        $now = now('UTC');
        $start = $now->copy()->subDays($days - 1)->startOfDay();
        // Activity means a retained signed-in record, not a site visit.
        $sources = [
            'food' => ['daily_food_logs','created_at'],
            'water' => ['water_logs','created_at'],
            'fasting' => ['fasting_sessions','created_at'],
            'journal' => ['daily_check_ins','updated_at'],
            'favorites' => ['user_saved_recipes','created_at'],
            'reviews' => ['recipe_ratings','updated_at'],
            'community' => ['community_posts','created_at'],
            'replies' => ['community_replies','created_at'],
            'planner' => ['planned_meals','created_at'],
            'photo' => ['ai_generation_usages','created_at'],
        ];
        $union = null;
        $available = [];
        foreach ($sources as $feature => [$table,$stamp]) {
            if (! Schema::hasTable($table) || ($feature === 'planner' && ! Schema::hasTable('meal_plans'))) continue;
            $available[] = $feature;
            $query = DB::table($table)->whereBetween($table.'.'.$stamp, [$start,$now]);
            $member = $table.'.user_id';
            if ($feature === 'planner') {
                $query->join('meal_plans','meal_plans.id','=','planned_meals.meal_plan_id');
                $member = 'meal_plans.user_id';
            }
            if ($feature === 'photo') $query->where('mode','food_photo')->where('status','success');
            if ($feature === 'reviews' || $feature === 'community') {
                if (Schema::hasColumn($table,'is_demo')) $query->where($table.'.is_demo',false);
            }
            if ($feature === 'community' || $feature === 'replies') {
                if (Schema::hasColumn($table,'deleted_at')) $query->whereNull($table.'.deleted_at');
            }
            if ($feature === 'replies') {
                if (Schema::hasTable('community_posts')) {
                    $query->join('community_posts','community_posts.id','=','community_replies.community_post_id');
                    if (Schema::hasColumn('community_posts','is_demo')) $query->where('community_posts.is_demo',false);
                    if (Schema::hasColumn('community_posts','deleted_at')) $query->whereNull('community_posts.deleted_at');
                }
            }
            $query->whereNotNull($member)->selectRaw("$member as member_id, {$table}.{$stamp} as occurred_at, ? as feature",[$feature]);
            $union = $union ? $union->unionAll($query) : $query;
        }

        $byFeature = collect();
        $byDay = collect();
        $engaged = $repeat = null;
        if ($union) {
            $byFeature = DB::query()->fromSub(clone $union,'events')->select('feature')
                ->selectRaw('COUNT(DISTINCT member_id) as members, COUNT(*) as records')->groupBy('feature')->get()->keyBy('feature');
            $byDay = DB::query()->fromSub(clone $union,'events')->selectRaw('DATE(occurred_at) as day, COUNT(DISTINCT member_id) as members')
                ->groupBy('day')->pluck('members','day');
            $memberDays = DB::query()->fromSub(clone $union,'events')->select('member_id')
                ->selectRaw('COUNT(DISTINCT DATE(occurred_at)) as days')->groupBy('member_id');
            $totals = DB::query()->fromSub($memberDays,'members')->selectRaw('COUNT(*) as engaged, SUM(CASE WHEN days >= 2 THEN 1 ELSE 0 END) as repeat_count')->first();
            $engaged = (int) $totals->engaged;
            $repeat = (int) $totals->repeat_count;
        }

        $new = User::query()->whereBetween('created_at',[$start,$now]);
        $newCount = (clone $new)->count();
        $onboarded = Schema::hasTable('weekly_planner_preferences') ? (clone $new)->whereExists(function ($q) {
            $q->selectRaw('1')->from('weekly_planner_preferences')->whereColumn('weekly_planner_preferences.user_id','users.id');
        })->count() : null;
        $plus = null;
        if (Schema::hasTable('plan_features') && Schema::hasTable('subscriptions')) {
            $plus = $access->activeMemberships($now)->distinct()->count('s.user_id');
        }

        return [
            'from'=>$start->toDateString(),'to'=>$now->toDateString(),'timezone'=>'UTC','period_days'=>$days,'is_demo'=>TabkhaDemo::enabled(),
            'stats'=>['new_members'=>$newCount,'new_members_onboarded'=>$onboarded,'engaged_members'=>$engaged,'repeat_members'=>$repeat,'active_plus'=>$plus],
            'features'=>collect(array_keys($sources))->map(function ($feature) use ($byFeature,$available) {
                if (! in_array($feature,$available,true)) return ['feature'=>$feature,'members'=>null,'records'=>null];
                return ['feature'=>$feature,'members'=>(int) ($byFeature[$feature]->members ?? 0),'records'=>(int) ($byFeature[$feature]->records ?? 0)];
            })->values(),
            'daily'=>collect(range(0,$days-1))->map(function ($offset) use ($start,$byDay,$union) {
                $day = $start->copy()->addDays($offset)->toDateString();
                return ['day'=>$day,'members'=>$union ? (int) ($byDay[$day] ?? 0) : null];
            })->values(),
        ];
    }
}
