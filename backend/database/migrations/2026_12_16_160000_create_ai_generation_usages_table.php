<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_generation_usages', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->char('guest_key_hash', 64)->nullable();
            $table->char('ip_key_hash', 64)->nullable();
            $table->string('mode', 24);
            $table->string('status', 16);
            $table->string('provider', 24)->nullable();
            $table->string('model', 120)->nullable();
            $table->unsignedInteger('prompt_tokens')->nullable();
            $table->unsignedInteger('completion_tokens')->nullable();
            $table->unsignedInteger('total_tokens')->nullable();
            $table->decimal('estimated_cost', 14, 8)->nullable();
            $table->string('failure_code', 48)->nullable();
            $table->timestamps();
            $table->index(['user_id', 'status', 'created_at'], 'ai_usage_user_day_idx');
            $table->index(['guest_key_hash', 'status', 'created_at'], 'ai_usage_guest_day_idx');
            $table->index(['ip_key_hash', 'created_at'], 'ai_usage_ip_day_idx');
            $table->index(['mode', 'status', 'created_at'], 'ai_usage_mode_day_idx');
        });

        Schema::create('ai_generation_quota_counters', function (Blueprint $table): void {
            $table->id();
            $table->char('quota_key', 64);
            $table->date('quota_date');
            $table->unsignedInteger('reserved_count')->default(0);
            $table->timestamps();
            $table->unique(['quota_key', 'quota_date'], 'ai_quota_key_date_unique');
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('ai_generation_usages') && Schema::hasTable('ai_generation_quota_counters')
            && (DB::table('ai_generation_usages')->exists() || DB::table('ai_generation_quota_counters')->exists())) {
            throw new RuntimeException('AI generation usage and quota records are retained; do not roll back this migration.');
        }
        Schema::dropIfExists('ai_generation_quota_counters');
        Schema::dropIfExists('ai_generation_usages');
    }
};
