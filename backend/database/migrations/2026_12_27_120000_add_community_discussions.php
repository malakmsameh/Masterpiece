<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('community_posts', function (Blueprint $table) {
            $table->string('kind', 16)->default('experience');
            $table->softDeletes();
        });
        Schema::create('community_replies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('community_post_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('body');
            $table->timestamps();
            $table->softDeletes();
            $table->index(['community_post_id','deleted_at','id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('community_replies');
        Schema::table('community_posts', function (Blueprint $table) {
            $table->dropColumn(['kind','deleted_at']);
        });
    }
};
