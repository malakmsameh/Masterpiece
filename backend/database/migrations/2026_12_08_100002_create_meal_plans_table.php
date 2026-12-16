<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('meal_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title', 150);
            $table->enum('plan_type', ['daily', 'weekly'])->default('weekly');
            $table->enum('creation_method', ['manual', 'ai'])->default('manual');
            $table->date('start_date');
            $table->date('end_date');
            $table->unsignedSmallInteger('daily_calorie_target')->nullable();
            $table->enum('status', ['active', 'archived'])->default('active');
            $table->timestamps();
            $table->index(['user_id', 'start_date', 'end_date']);
        });
    }

    public function down(): void { Schema::dropIfExists('meal_plans'); }
};
