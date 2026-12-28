<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        $this->changeNullability(true);
    }

    public function down(): void
    {
        $missing = DB::table('user_profiles')
            ->whereNull('height_cm')->orWhereNull('current_weight')->orWhereNull('target_weight')
            ->orWhereNull('activity_level')->orWhereNull('fitness_goal')
            ->orWhereNull('daily_calorie_target')->orWhereNull('daily_water_target')->exists();
        if ($missing) throw new RuntimeException('Optional profile fields contain data that the old schema cannot represent.');

        $this->changeNullability(false);
    }

    private function changeNullability(bool $nullable): void
    {
        Schema::table('user_profiles', function (Blueprint $table) use ($nullable) {
            $table->double('height_cm')->nullable($nullable)->change();
            $table->double('current_weight')->nullable($nullable)->change();
            $table->double('target_weight')->nullable($nullable)->change();
            $table->enum('activity_level', ['light', 'moderate', 'active'])->nullable($nullable)->change();
            $table->enum('fitness_goal', ['lose', 'maintain', 'gain', 'bulk', 'balanced'])->nullable($nullable)->change();
            $table->integer('daily_calorie_target')->nullable($nullable)->change();
            $table->integer('daily_water_target')->nullable($nullable)->change();
        });
    }
};
