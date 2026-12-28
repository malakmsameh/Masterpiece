<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('daily_food_log_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('daily_food_log_id')->constrained()->cascadeOnDelete();
            $table->foreignId('ingredient_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('grams', 8, 2);
            $table->json('ingredient_snapshot');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_food_log_items');
    }
};
