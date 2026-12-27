<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('community_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('recipe_id')->constrained()->cascadeOnDelete();
            $table->string('seed_key')->nullable()->unique();
            $table->string('title', 120);
            $table->string('title_ar', 120);
            $table->text('body');
            $table->text('body_ar');
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });
        Schema::table('recipe_ratings', function (Blueprint $table) {
            $table->boolean('is_demo')->default(false);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('community_posts');
        Schema::table('recipe_ratings', fn (Blueprint $table) => $table->dropColumn('is_demo'));
    }
};
