<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recipe_translations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->cascadeOnDelete();
            $table->string('locale', 2);
            $table->string('title', 255)->nullable();
            $table->text('description')->nullable();
            $table->longText('instructions')->nullable();
            $table->text('nutrition_note')->nullable();
            $table->string('status', 24)->default('draft');
            $table->string('content_source', 12)->nullable();
            $table->string('source_locale', 2)->nullable();
            $table->foreignId('source_translation_id')->nullable()->constrained('recipe_translations')->nullOnDelete();
            $table->char('content_hash', 64)->nullable();
            $table->char('source_content_hash', 64)->nullable();
            $table->json('source_content_snapshot')->nullable();
            $table->foreignId('created_by_admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->foreignId('reviewed_by_admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->text('review_notes')->nullable();
            $table->timestamps();

            $table->unique(['recipe_id', 'locale'], 'recipe_translation_locale_unique');
            $table->index(['locale', 'status', 'recipe_id'], 'recipe_translation_public_lookup_idx');
            $table->index(['source_translation_id', 'status'], 'recipe_translation_source_idx');
        });

        if (DB::connection()->getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE recipe_translations ADD CONSTRAINT recipe_translations_locale_check CHECK (locale IN ('ar', 'en'))");
            DB::statement("ALTER TABLE recipe_translations ADD CONSTRAINT recipe_translations_status_check CHECK (status IN ('draft', 'pending_review', 'approved', 'rejected', 'needs_review'))");
            DB::statement("ALTER TABLE recipe_translations ADD CONSTRAINT recipe_translations_source_check CHECK (content_source IS NULL OR content_source IN ('original', 'manual', 'AI'))");
            DB::statement("ALTER TABLE recipe_translations ADD CONSTRAINT recipe_translations_source_locale_check CHECK (source_locale IS NULL OR source_locale IN ('ar', 'en'))");
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('recipe_translations') && DB::table('recipe_translations')->exists()) {
            throw new RuntimeException('Recipe translation data exists. Roll back application code only; preserve bilingual recipe data.');
        }

        Schema::dropIfExists('recipe_translations');
    }
};
