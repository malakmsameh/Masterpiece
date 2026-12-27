<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_prompts', function (Blueprint $table): void {
            $table->id();
            $table->string('feature', 32)->unique();
            $table->longText('prompt');
            $table->unsignedInteger('version')->default(0);
            $table->foreignId('created_by_admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->foreignId('updated_by_admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('ai_prompt_versions', function (Blueprint $table): void {
            $table->id();
            $table->string('feature', 32);
            $table->unsignedInteger('version');
            $table->longText('prompt');
            $table->string('action', 24);
            $table->unsignedInteger('restored_from_version')->nullable();
            $table->foreignId('changed_by_admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();
            $table->unique(['feature', 'version'], 'ai_prompt_feature_version_unique');
            $table->index(['feature', 'created_at'], 'ai_prompt_history_idx');
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('ai_prompt_versions') && Schema::hasTable('ai_prompts')
            && (DB::table('ai_prompt_versions')->exists() || DB::table('ai_prompts')->exists())) {
            throw new RuntimeException('Prompt settings and history are retained; do not roll back user-managed prompts.');
        }

        Schema::dropIfExists('ai_prompt_versions');
        Schema::dropIfExists('ai_prompts');
    }
};
