<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('recipes', function (Blueprint $table) {
            $table->double('calories_per_serving')->nullable()->change();
            $table->double('protein_per_serving')->nullable()->change();
            $table->double('carbs_per_serving')->nullable()->change();
            $table->double('fat_per_serving')->nullable()->change();
            $table->double('fiber_per_serving')->nullable()->change();
        });

        Schema::table('ingredients', function (Blueprint $table) {
            $table->decimal('calories_per_100g', 8, 2)->nullable()->change();
            $table->decimal('protein_per_100g', 8, 2)->nullable()->change();
            $table->decimal('carbohydrates_per_100g', 8, 2)->nullable()->change();
            $table->decimal('fat_per_100g', 8, 2)->nullable()->change();
            $table->decimal('fiber_per_100g', 8, 2)->nullable()->change();
        });
    }

    public function down(): void
    {
        DB::table('recipes')->whereNull('calories_per_serving')->update(['calories_per_serving' => 0]);
        DB::table('recipes')->whereNull('protein_per_serving')->update(['protein_per_serving' => 0]);
        DB::table('recipes')->whereNull('carbs_per_serving')->update(['carbs_per_serving' => 0]);
        DB::table('recipes')->whereNull('fat_per_serving')->update(['fat_per_serving' => 0]);
        DB::table('recipes')->whereNull('fiber_per_serving')->update(['fiber_per_serving' => 0]);

        DB::table('ingredients')->whereNull('calories_per_100g')->update(['calories_per_100g' => 0]);
        DB::table('ingredients')->whereNull('protein_per_100g')->update(['protein_per_100g' => 0]);
        DB::table('ingredients')->whereNull('carbohydrates_per_100g')->update(['carbohydrates_per_100g' => 0]);
        DB::table('ingredients')->whereNull('fat_per_100g')->update(['fat_per_100g' => 0]);
        DB::table('ingredients')->whereNull('fiber_per_100g')->update(['fiber_per_100g' => 0]);

        Schema::table('recipes', function (Blueprint $table) {
            $table->double('calories_per_serving')->nullable(false)->change();
            $table->double('protein_per_serving')->nullable(false)->change();
            $table->double('carbs_per_serving')->nullable(false)->change();
            $table->double('fat_per_serving')->nullable(false)->change();
            $table->double('fiber_per_serving')->nullable(false)->change();
        });

        Schema::table('ingredients', function (Blueprint $table) {
            $table->decimal('calories_per_100g', 8, 2)->nullable(false)->change();
            $table->decimal('protein_per_100g', 8, 2)->nullable(false)->change();
            $table->decimal('carbohydrates_per_100g', 8, 2)->nullable(false)->change();
            $table->decimal('fat_per_100g', 8, 2)->nullable(false)->change();
            $table->decimal('fiber_per_100g', 8, 2)->nullable(false)->change();
        });
    }
};
