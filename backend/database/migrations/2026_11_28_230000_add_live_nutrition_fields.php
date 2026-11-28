<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('recipe_ingredients', function (Blueprint $table): void {
            $table->decimal('quantity_grams', 10, 2)->nullable()->after('quantity');
        });
        DB::table('recipe_ingredients')->whereRaw('LOWER(unit) IN (?, ?, ?)', ['g', 'gram', 'grams'])
            ->update(['quantity_grams' => DB::raw('quantity')]);
        DB::table('recipe_ingredients')->whereRaw('LOWER(unit) IN (?, ?, ?)', ['kg', 'kilogram', 'kilograms'])
            ->update(['quantity_grams' => DB::raw('quantity * 1000')]);

        Schema::table('recipes', function (Blueprint $table): void {
            $table->double('calories_per_serving')->nullable()->change();
            $table->double('protein_per_serving')->nullable()->change();
            $table->double('carbs_per_serving')->nullable()->change();
            $table->double('fat_per_serving')->nullable()->change();
            $table->double('fiber_per_serving')->nullable()->change();
            $table->string('nutrition_status', 20)->default('estimated')->after('fiber_per_serving');
            $table->text('nutrition_note')->nullable()->after('nutrition_status');
        });

        // The old seeded Mansaf figure was unsupported by its ingredient
        // records, including missing jameed nutrition.
        DB::table('recipes')->where('title', 'Mansaf')->update([
            'calories_per_serving' => null,
            'protein_per_serving' => null,
            'carbs_per_serving' => null,
            'fat_per_serving' => null,
            'fiber_per_serving' => null,
            'nutrition_status' => 'unverified',
            'nutrition_note' => 'Nutrition needs recalculation from weighed ingredients; jameed varies by product and has no catalog nutrition value.',
        ]);
    }

    public function down(): void
    {
        DB::table('recipes')->whereNull('calories_per_serving')->update([
            'calories_per_serving' => 0,
            'protein_per_serving' => 0,
            'carbs_per_serving' => 0,
            'fat_per_serving' => 0,
            'fiber_per_serving' => 0,
        ]);
        Schema::table('recipes', function (Blueprint $table): void {
            $table->dropColumn(['nutrition_status', 'nutrition_note']);
            $table->double('calories_per_serving')->nullable(false)->change();
            $table->double('protein_per_serving')->nullable(false)->change();
            $table->double('carbs_per_serving')->nullable(false)->change();
            $table->double('fat_per_serving')->nullable(false)->change();
            $table->double('fiber_per_serving')->nullable(false)->change();
        });
        Schema::table('recipe_ingredients', function (Blueprint $table): void {
            $table->dropColumn('quantity_grams');
        });
    }
};
