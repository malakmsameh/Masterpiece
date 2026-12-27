<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function (): void {
            DB::table('recipes')->orderBy('id')->chunkById(100, function ($recipes): void {
                foreach ($recipes as $recipe) {
                    foreach ([
                        'en' => ['title', 'description', 'instructions'],
                        'ar' => ['title_ar', 'description_ar', 'instructions_ar'],
                    ] as $locale => [$titleColumn, $descriptionColumn, $instructionsColumn]) {
                        $content = [
                            'title' => $recipe->{$titleColumn},
                            'description' => $recipe->{$descriptionColumn},
                            'instructions' => $recipe->{$instructionsColumn},
                            'nutrition_note' => $locale === 'en' ? $recipe->nutrition_note : null,
                        ];
                        $encoded = json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
                        $translationId = DB::table('recipe_translations')->insertGetId([
                            'recipe_id' => $recipe->id,
                            'locale' => $locale,
                            ...$content,
                            'status' => 'needs_review',
                            'content_source' => null,
                            'source_locale' => null,
                            'source_translation_id' => null,
                            'content_hash' => hash('sha256', $encoded),
                            'source_content_hash' => null,
                            'source_content_snapshot' => null,
                            'created_by_admin_id' => null,
                            'reviewed_by_admin_id' => null,
                            'submitted_at' => null,
                            'reviewed_at' => null,
                            'approved_at' => null,
                            'review_notes' => 'Legacy content copied without language or approval inference; verify before publication.',
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);

                        $units = DB::table('recipe_ingredients')->where('recipe_id', $recipe->id)->orderBy('id')->get(['id']);
                        foreach ($units as $unit) {
                            DB::table('recipe_ingredient_translations')->insert([
                                'recipe_translation_id' => $translationId,
                                'recipe_ingredient_id' => $unit->id,
                                'unit_label' => null,
                                'created_at' => now(),
                                'updated_at' => now(),
                            ]);
                        }
                    }
                }
            });
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('recipe_translations') && DB::table('recipe_translations')->exists()) {
            throw new RuntimeException('Candidate and reviewed translation rows are preserved; do not roll back their backfill.');
        }
    }
};
