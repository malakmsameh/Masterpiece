<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\User;
use App\Services\WeeklyPlannerAccess;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminEngagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_report_is_admin_only_and_counts_distinct_members_without_private_content(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-31T11:00:00Z'));
        $base='/api/admin/dashboard/engagement';
        $this->getJson($base)->assertUnauthorized();
        $first=User::factory()->create(['email'=>'private-one@example.test']);
        $second=User::factory()->create();
        $old=User::factory()->create(['created_at'=>now()->subDays(15)]);
        $this->actingAs($first,'sanctum')->getJson($base)->assertForbidden();
        $first->foodLogs()->create(['calories'=>1234,'servings'=>1,'consumed_at'=>'2026-12-30 12:00:00','notes'=>'private meal']);
        $first->waterLogs()->create(['amount_ml'=>750,'logged_at'=>now()]);
        $this->travelTo(CarbonImmutable::parse('2026-12-30T11:00:00Z'));
        $first->dailyCheckIns()->create(['date'=>'2026-12-30','notes'=>'very private journal','activity_minutes'=>20]);
        $this->travelTo(CarbonImmutable::parse('2026-12-16T11:00:00Z'));
        $old->waterLogs()->create(['amount_ml'=>500,'logged_at'=>now()]);
        $this->travelTo(CarbonImmutable::parse('2026-12-31T11:00:00Z'));
        foreach ([[$second->id,'success'],[$second->id,'failure'],[null,'success']] as [$user,$status]) {
            DB::table('ai_generation_usages')->insert(['user_id'=>$user,'mode'=>'food_photo','status'=>$status,'created_at'=>now()]);
        }
        DB::table('weekly_planner_preferences')->insert(['user_id'=>$first->id,'goal'=>'balanced','adult_confirmed'=>false]);
        $plan=DB::table('subscription_plans')->insertGetId(['name'=>'Test Plus','price'=>0,'currency'=>'JOD','billing_cycle'=>'month','is_active'=>true]);
        DB::table('plan_features')->insert(['subscription_plan_id'=>$plan,'feature_id'=>DB::table('features')->where('slug',WeeklyPlannerAccess::FEATURE)->value('id'),'usage_limit'=>5]);
        $first->subscriptions()->create(['subscription_plan_id'=>$plan,'status'=>'active','start_date'=>now()->subDay(),'end_date'=>now()->addDay()]);
        $old->subscriptions()->create(['subscription_plan_id'=>$plan,'status'=>'active','start_date'=>now()->subDays(15),'end_date'=>now()->subDay()]);
        $admin=Admin::create(['name'=>'Analytics QA','email'=>'admin@example.test','password'=>'password','is_active'=>true]);
        $this->actingAs($admin,'sanctum');
        $report=$this->getJson($base.'?days=7')->assertOk()->assertJsonPath('stats.engaged_members',2)
            ->assertJsonPath('stats.repeat_members',1)->assertJsonPath('stats.new_members',2)
            ->assertJsonPath('stats.new_members_onboarded',1)->assertJsonPath('stats.active_plus',1)
            ->assertJsonCount(7,'daily')->assertJsonPath('daily.5.members',1)->assertJsonPath('daily.6.members',2)
            ->assertDontSee('private-one@example.test')->assertDontSee('very private journal')->assertDontSee('private meal')
            ->assertDontSee('1234')->json();
        $rows=collect($report['features'])->keyBy('feature');
        $this->assertSame(1,$rows['photo']['members']);
        $this->assertSame(1,$rows['photo']['records']);
        $this->assertSame(1,$rows['journal']['records']);
        $this->assertSame(1,$rows['food']['records']);
        $this->getJson($base.'?days=30')->assertOk()->assertJsonPath('stats.engaged_members',3)->assertJsonCount(30,'daily');
        $this->getJson($base.'?days=365')->assertUnprocessable();
    }
}
