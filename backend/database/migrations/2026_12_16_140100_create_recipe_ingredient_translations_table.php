<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recipe_ingredient_translations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('recipe_translation_id')->constrained('recipe_translations')->cascadeOnDelete();
            $table->foreignId('recipe_ingredient_id')->constrained('recipe_ingredients')->cascadeOnDelete();
            $table->string('unit_label', 255)->nullable();
            $table->timestamps();

            $table->unique(['recipe_translation_id', 'recipe_ingredient_id'], 'recipe_ingredient_translation_pair_unique');
            $table->index('recipe_ingredient_id', 'recipe_ingredient_translation_line_idx');
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('recipe_ingredient_translations') && DB::table('recipe_ingredient_translations')->exists()) {
            throw new RuntimeException('Localized ingredient unit data exists. Roll back application code only; preserve bilingual recipe data.');
        }

        Schema::dropIfExists('recipe_ingredient_translations');
    }
};
