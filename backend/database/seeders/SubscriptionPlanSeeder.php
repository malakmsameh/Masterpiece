<?php

namespace Database\Seeders;

use App\Models\Feature;
use App\Models\SubscriptionPlan;
use Illuminate\Database\Seeder;

class SubscriptionPlanSeeder extends Seeder
{
    public function run(): void
    {
        // Keep only a no-payment free tier until Tabkha's paid pricing is decided.
        $plan = SubscriptionPlan::query()->firstOrCreate(
            ['name' => 'Free'],
            [
                'description' => 'Free Tabkha access. Usage limits are provisional and managed in application configuration.',
                'price' => 0,
                'currency' => 'JOD',
                'billing_cycle' => 'month',
                'is_active' => true,
            ],
        );
        $feature = Feature::query()->firstOrCreate(
            ['slug' => 'ai_recipe_generator'],
            ['name' => 'AI Recipe Generator', 'description' => 'Daily generated recipe allowance.'],
        );

        $plan->features()->syncWithoutDetaching([
            $feature->id => ['usage_limit' => (int) config('ai.generator.free_daily_limit', 10)],
        ]);
    }
}
