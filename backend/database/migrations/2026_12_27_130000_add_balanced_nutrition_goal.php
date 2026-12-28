<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('user_profiles', function (Blueprint $table) {
            $table->enum('fitness_goal', ['lose', 'maintain', 'gain', 'bulk', 'balanced'])->change();
        });
    }

    public function down(): void
    {
        if (DB::table('user_profiles')->where('fitness_goal', 'balanced')->exists()) {
            throw new RuntimeException('Convert balanced profiles explicitly before rolling back this migration.');
        }
        Schema::table('user_profiles', function (Blueprint $table) {
            $table->enum('fitness_goal', ['lose', 'maintain', 'gain', 'bulk'])->change();
        });
    }
};
