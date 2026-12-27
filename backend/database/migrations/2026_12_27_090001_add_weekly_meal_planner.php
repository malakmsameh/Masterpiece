<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('weekly_planner_preferences', function (Blueprint $table) {
            $table->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();
            $table->string('goal', 16);
            $table->unsignedSmallInteger('daily_target')->nullable();
            $table->unsignedSmallInteger('max_minutes')->nullable();
            $table->boolean('adult_confirmed');
            $table->timestamps();
        });
        Schema::create('weekly_planner_usage', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('week_start');
            $table->unsignedSmallInteger('reserved')->default(0);
            $table->primary(['user_id', 'week_start']);
        });
        DB::table('features')->insertOrIgnore([
            'slug' => 'weekly-ai-meal-planner', 'name' => 'Weekly AI meal planner',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        // A zero-price, one-time local demo trial. Production paid plans must be provisioned separately.
        if (preg_match('/^tabkha_demo_[a-z0-9]{1,32}$/', DB::connection()->getDatabaseName())) {
            $id = DB::table('subscription_plans')->where('name','Tabkha Weekly Plus Demo Trial')->where('price',0)->value('id')
                ?? DB::table('subscription_plans')->insertGetId([
                'name' => 'Tabkha Weekly Plus Demo Trial', 'description' => 'Seven-day local demo; never billed.',
                'price' => 0, 'currency' => 'JOD', 'billing_cycle' => 'month', 'is_active' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('plan_features')->insertOrIgnore([
                'subscription_plan_id' => $id, 'feature_id' => DB::table('features')->where('slug','weekly-ai-meal-planner')->value('id'),
                'usage_limit' => 5, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('weekly_planner_usage');
        Schema::dropIfExists('weekly_planner_preferences');
        // Do not delete memberships or a shared feature on rollback.
    }
};
