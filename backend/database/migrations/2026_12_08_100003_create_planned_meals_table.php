<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('planned_meals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('meal_plan_id')->constrained()->cascadeOnDelete();
            $table->foreignId('recipe_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('meal_type_id')->nullable()->constrained()->nullOnDelete();
            $table->date('scheduled_date');
            $table->decimal('servings', 5, 2)->default(1);
            $table->string('custom_meal_name', 200)->nullable();
            $table->decimal('custom_calories', 8, 2)->nullable();
            $table->decimal('custom_protein', 8, 2)->nullable();
            $table->decimal('custom_carbs', 8, 2)->nullable();
            $table->decimal('custom_fat', 8, 2)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['meal_plan_id', 'scheduled_date']);
        });
    }

    public function down(): void { Schema::dropIfExists('planned_meals'); }
};
