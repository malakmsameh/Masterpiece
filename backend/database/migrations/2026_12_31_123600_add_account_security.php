<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        foreach (['users', 'admins'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->text('two_factor_secret')->nullable();
                $table->text('two_factor_recovery_codes')->nullable();
                $table->unsignedBigInteger('two_factor_last_step')->nullable();
            });
        }
        Schema::table('users', function (Blueprint $table) {
            $table->string('google_id', 255)->nullable()->unique();
            $table->boolean('google_only')->default(false);
        });
    }
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['google_id']);
            $table->dropColumn(['google_id','google_only']);
        });
        foreach (['users','admins'] as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->dropColumn(['two_factor_secret','two_factor_recovery_codes','two_factor_last_step']));
        }
    }
};
