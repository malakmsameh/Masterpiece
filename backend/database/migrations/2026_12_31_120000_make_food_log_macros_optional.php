<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('daily_food_logs', function (Blueprint $table) {
            foreach (['protein', 'carbohydrates', 'fat'] as $field) {
                $table->decimal($field, 8, 2)->nullable()->default(null)->change();
            }
        });
    }

    public function down(): void
    {
        foreach (['protein', 'carbohydrates', 'fat'] as $field) {
            DB::table('daily_food_logs')->whereNull($field)->update([$field => 0]);
        }
        Schema::table('daily_food_logs', function (Blueprint $table) {
            foreach (['protein', 'carbohydrates', 'fat'] as $field) {
                $table->decimal($field, 8, 2)->nullable(false)->default(0)->change();
            }
        });
    }
};
