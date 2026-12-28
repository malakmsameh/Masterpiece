<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Models\RecipeIngredientTranslation;
use App\Models\RecipeTranslation;
use App\Services\RecipeTranslationService;
use App\Services\AiCompletionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RecipeTranslationController extends Controller
{
    public function generate(Request $request, Recipe $recipe, string $locale, AiCompletionService $ai): JsonResponse
    {
        $this->assertLocale($locale);
        $data = $request->validate(['source_locale' => ['required', 'string', 'in:ar,en'], 'save_empty_draft' => ['prohibited']]);
        $sourceLocale = $data['source_locale'];
        abort_if($sourceLocale === $locale, 422, 'Choose the other language as the source.');
        $source = $recipe->translations()->where('locale', $sourceLocale)->first();
        if (! $source || ! $this->hasUsableSourceText($source->title)
            || ! $this->hasUsableSourceText($source->description) || ! $this->hasUsableSourceText($source->instructions)) {
            return response()->json([
                'message' => $locale === 'ar'
                    ? 'اكتبي عنوانًا وخطوات تحضير واضحة باللغة الأصلية واحفظيها قبل الترجمة.'
                    : 'Save a clear title, description, and cooking steps in the source language before translating.',
                'failure_code' => 'source_content_incomplete',
            ], 422);
        }
        $nameField = $sourceLocale === 'ar' ? 'name_ar' : 'name';
        $noteField = $sourceLocale === 'ar' ? 'notes_ar' : 'notes';
        $sourceUnits = $source->ingredientUnits()->get()->keyBy('recipe_ingredient_id');
        $lines = $recipe->ingredients()->with('ingredient')->orderBy('id')->get()->map(fn ($line) => [
            'recipe_ingredient_id' => (int) $line->id,
            'ingredient_name' => $line->ingredient?->{$nameField},
            'quantity' => $line->quantity,
            'quantity_grams' => $line->quantity_grams,
            'source_unit' => $line->unit,
            'source_unit_label' => $sourceUnits->get($line->id)?->unit_label,
            'source_note' => $line->{$noteField},
        ])->values()->all();
        $lineSchema = [
            'type' => 'object',
            'additionalProperties' => false,
            'properties' => [
                'recipe_ingredient_id' => ['type' => 'integer'],
                'unit_label' => ['type' => 'string'],
                'notes' => ['type' => 'string'],
            ],
            'required' => ['recipe_ingredient_id', 'unit_label', 'notes'],
        ];
        $schema = [
            'type' => 'object',
            'additionalProperties' => false,
            'properties' => [
                'title' => ['type' => 'string'],
                'description' => ['type' => 'string'],
                'instructions' => ['type' => 'string'],
                'nutrition_note' => ['type' => 'string'],
                'ingredient_units' => ['type' => 'array', 'items' => $lineSchema],
            ],
            'required' => ['title', 'description', 'instructions', 'nutrition_note', 'ingredient_units'],
        ];
        $completion = $ai->jsonWithUsage('recipe_translator', [
            'source_locale' => $sourceLocale,
            'target_locale' => $locale,
            'source_recipe' => [
                'title' => $source->title,
                'description' => $source->description,
                'instructions' => $source->instructions,
                'nutrition_note' => $source->nutrition_note,
                'preparation_time' => $recipe->preparation_time,
                'cooking_time' => $recipe->cooking_time,
                'servings' => $recipe->servings,
                'ingredient_lines' => $lines,
            ],
            'required_json_schema' => [
                'title' => 'string', 'description' => 'string', 'instructions' => 'string', 'nutrition_note' => 'string',
                'ingredient_units' => [['recipe_ingredient_id' => 'integer copied exactly', 'unit_label' => 'string', 'notes' => 'string']],
            ],
        ], $locale, $schema);
        $proposal = $completion['data'];

        if (! is_array($proposal) || ! $this->validTranslationProposal($proposal, $lines)) {
            $message = $locale === 'ar'
                ? 'تعذر إنشاء ترجمة مكتملة. لم يُحفظ أي محتوى؛ حاول مرة أخرى أو حرّر الترجمة يدوياً.'
                : 'The translator could not create a complete result. Nothing was saved; try again or edit the translation manually.';
            return response()->json(['message' => $message, 'failure_code' => $completion['failure_code'] ?? 'incomplete_proposal'], 502);
        }
        $sourceFreeText = $source->title.' '.$source->description.' '.$source->instructions.' '.$source->nutrition_note.' '.collect($lines)->pluck('source_note')->implode(' ').' '.collect($lines)->pluck('source_unit_label')->implode(' ');
        $targetFreeText = $proposal['title'].' '.$proposal['description'].' '.$proposal['instructions'].' '.$proposal['nutrition_note'].' '.collect($proposal['ingredient_units'])->pluck('notes')->implode(' ').' '.collect($proposal['ingredient_units'])->pluck('unit_label')->implode(' ');
        if (! $this->sameNumericTokens($sourceFreeText, $targetFreeText)) {
            $message = $locale === 'ar'
                ? 'غيّرت الترجمة تفاصيل رقمية. لم يُحفظ شيء؛ حاول مجدداً أو حرّر الترجمة يدوياً.'
                : 'The generated translation changed numeric details. Nothing was saved; regenerate or edit it manually.';
            return response()->json(['message' => $message, 'failure_code' => 'numeric_details_changed'], 422);
        }

        return response()->json(['source_locale' => $sourceLocale, 'target_locale' => $locale, 'proposal' => $proposal, 'saved' => false, 'message' => 'Review and edit this translation, then save it as a draft. It is not approved or public.']);
    }

    public function index(Request $request, Recipe $recipe): JsonResponse
    {
        $locale = $request->validate(['locale' => ['required', 'in:ar,en']])['locale'];
        $translations = $recipe->translations()->where('locale', $locale)->with(['reviewer:id,name', 'createdByAdmin:id,name', 'ingredientUnits'])->get();
        $translation = $translations->first();
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $noteField = $locale === 'ar' ? 'notes_ar' : 'notes';
        $lines = $recipe->ingredients()->with('ingredient')->orderBy('id')->get()->map(function (RecipeIngredient $line) use ($translation, $nameField, $noteField): array {
            return [
                'id' => $line->id,
                'ingredient_id' => $line->ingredient_id,
                'name' => $line->ingredient?->{$nameField},
                'quantity' => $line->quantity,
                'quantity_grams' => $line->quantity_grams,
                'unit' => $line->unit,
                'notes' => $line->{$noteField},
                'unit_label' => $translation?->ingredientUnits->firstWhere('recipe_ingredient_id', $line->id)?->unit_label,
            ];
        })->values();

        $sourceLocale = $locale === 'ar' ? 'en' : 'ar';
        $sourceId = $recipe->translations()->where('locale', $sourceLocale)->value('id');
        return response()->json(['recipe_id' => $recipe->id, 'locale' => $locale, 'translations' => $translations, 'ingredient_lines' => $lines, 'source_translation_id' => $sourceId]);
    }

    public function update(Request $request, Recipe $recipe, string $locale, RecipeTranslationService $service): JsonResponse
    {
        $this->assertLocale($locale);
        $data = $request->validate([
            'title' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:15000'],
            'instructions' => ['nullable', 'string', 'max:30000'],
            'nutrition_note' => ['nullable', 'string', 'max:15000'],
            'content_source' => ['required', 'string', 'in:original,manual,AI'],
            'source_locale' => ['required', 'string', 'in:ar,en'],
            'source_translation_id' => ['nullable', 'integer', 'exists:recipe_translations,id'],
            'confirm_overwrite' => ['sometimes', 'boolean'],
            'ingredient_units' => ['required', 'array'],
            'ingredient_units.*.recipe_ingredient_id' => ['required', 'integer', 'distinct', 'exists:recipe_ingredients,id'],
            'ingredient_units.*.unit_label' => ['present', 'nullable', 'string', 'max:255'],
            'ingredient_units.*.notes' => ['present', 'nullable', 'string', 'max:5000'],
        ]);

        $sourceTranslation = null;
        if ($data['source_translation_id'] ?? null) {
            $sourceTranslation = RecipeTranslation::query()
                ->where('recipe_id', $recipe->id)
                ->where('locale', $data['source_locale'])
                ->whereKey($data['source_translation_id'])
                ->first();
            if (! $sourceTranslation || $sourceTranslation->locale === $locale) {
                throw ValidationException::withMessages(['source_translation_id' => 'Choose a source translation for the same recipe in the other language.']);
            }
        }
        if ($data['content_source'] === 'original' && ($data['source_locale'] !== $locale || $sourceTranslation)) {
            throw ValidationException::withMessages(['source_locale' => 'Original content must use its own locale and cannot reference another translation.']);
        }
        if ($data['source_locale'] !== $locale && ! $sourceTranslation) {
            throw ValidationException::withMessages(['source_translation_id' => 'Select the same recipe’s source translation to track its content.']);
        }

        $expectedIds = $recipe->ingredients()->orderBy('id')->pluck('id')->map(fn ($id) => (int) $id)->all();
        $submittedIds = collect($data['ingredient_units'])->pluck('recipe_ingredient_id')->map(fn ($id) => (int) $id)->sort()->values()->all();
        if ($expectedIds !== $submittedIds) {
            throw ValidationException::withMessages(['ingredient_units' => 'Include every current recipe ingredient line exactly once.']);
        }

        $existing = $recipe->translations()->where('locale', $locale)->first();
        $nextText = collect(['title', 'description', 'instructions', 'nutrition_note'])->mapWithKeys(fn ($key) => [$key => $data[$key] ?? null])->all();
        $contentChanged = $existing && $this->translationContentChanged($recipe, $existing, $nextText, $data['ingredient_units']);
        $sourceChanged = $existing && ($existing->content_source !== $data['content_source']
            || $existing->source_locale !== $data['source_locale']
            || (int) ($existing->source_translation_id ?? 0) !== (int) ($sourceTranslation?->id ?? 0));
        if ($existing && ($contentChanged || $sourceChanged)) {
            abort_unless(($data['confirm_overwrite'] ?? false) === true, 409, 'Confirm the locale-specific content update before saving.');
        }

        $translation = DB::transaction(function () use ($request, $recipe, $locale, $data, $sourceTranslation, $existing, $nextText, $service): RecipeTranslation {
            $translation = $existing ?? new RecipeTranslation(['recipe_id' => $recipe->id, 'locale' => $locale, 'status' => 'draft']);
            $wasChanged = $existing && ($this->translationContentChanged($recipe, $existing, $nextText, $data['ingredient_units'])
                || $existing->content_source !== $data['content_source']
                || $existing->source_locale !== $data['source_locale']
                || (int) ($existing->source_translation_id ?? 0) !== (int) ($sourceTranslation?->id ?? 0));
            $oldHash = $existing?->content_hash;

            $translation->fill($nextText);
            $translation->content_source = $data['content_source'];
            $translation->source_locale = $data['source_locale'];
            $translation->source_translation_id = $sourceTranslation?->id;
            $translation->created_by_admin_id ??= $request->user()->id;
            if (! $existing) {
                $translation->status = 'draft';
            } elseif ($wasChanged) {
                $translation->status = in_array($existing->status, ['approved', 'pending_review', 'needs_review'], true) ? 'needs_review' : 'draft';
                $translation->reviewed_by_admin_id = null;
                $translation->reviewed_at = null;
                $translation->approved_at = null;
                $translation->submitted_at = null;
            }

            $translation->review_notes = $wasChanged ? null : $translation->review_notes;
            $translation->save();

            $noteColumn = $locale === 'ar' ? 'notes_ar' : 'notes';
            foreach ($data['ingredient_units'] as $unitData) {
                $line = RecipeIngredient::query()->where('recipe_id', $recipe->id)->findOrFail($unitData['recipe_ingredient_id']);
                $line->{$noteColumn} = $unitData['notes'];
                $line->save();
                RecipeIngredientTranslation::query()->updateOrCreate(
                    ['recipe_translation_id' => $translation->id, 'recipe_ingredient_id' => $line->id],
                    ['unit_label' => $unitData['unit_label']],
                );
            }

            $translation->load('recipe.ingredients.ingredient', 'ingredientUnits');
            $translation->content_hash = $service->contentHash($translation);
            if ($sourceTranslation) {
                $sourceTranslation->load('recipe.ingredients.ingredient', 'ingredientUnits');
                $translation->source_content_hash = $service->contentHash($sourceTranslation);
                $translation->source_content_snapshot = $service->sourceSnapshot($sourceTranslation);
            } else {
                $translation->source_content_hash = $translation->content_hash;
                $translation->source_content_snapshot = $service->sourceSnapshot($translation);
            }
            $translation->save();

            if ($oldHash !== null && $oldHash !== $translation->content_hash) {
                $this->invalidateDependents($translation, $translation->content_hash);
            }

            return $translation->fresh()->load(['reviewer:id,name', 'createdByAdmin:id,name', 'ingredientUnits']);
        });

        return response()->json(['translation' => $translation]);
    }

    public function submit(Recipe $recipe, string $locale, RecipeTranslationService $service): JsonResponse
    {
        $this->assertLocale($locale);
        $translation = $recipe->translations()->where('locale', $locale)->with(['ingredientUnits', 'sourceTranslation'])->firstOrFail();
        $this->assertComplete($translation, $recipe);
        if ($translation->source_translation_id && (! $translation->sourceTranslation || ! hash_equals((string) $translation->source_content_hash, $service->contentHash($translation->sourceTranslation))) ) {
            $translation->update(['status' => 'needs_review', 'approved_at' => null, 'reviewed_by_admin_id' => null, 'reviewed_at' => null]);
            return response()->json(['message' => 'The source translation changed. Review this translation again before submitting.'], 409);
        }

        $translation->update([
            'status' => 'pending_review',
            'submitted_at' => now(),
            'reviewed_by_admin_id' => null,
            'reviewed_at' => null,
            'approved_at' => null,
            'review_notes' => null,
        ]);

        return response()->json(['translation' => $translation->fresh(), 'message' => 'Translation submitted for review.']);
    }

    public function approve(Request $request, Recipe $recipe, string $locale, RecipeTranslationService $service): JsonResponse
    {
        $this->assertLocale($locale);
        $translation = $recipe->translations()->where('locale', $locale)->with('sourceTranslation')->firstOrFail();
        abort_unless($translation->status === 'pending_review', 409, 'Only pending translations can be approved.');
        $this->assertComplete($translation, $recipe);

        if ($translation->source_translation_id) {
            $source = $translation->sourceTranslation;
            if (! $source || ! hash_equals((string) $translation->source_content_hash, $service->contentHash($source))) {
                $translation->update(['status' => 'needs_review', 'reviewed_by_admin_id' => null, 'reviewed_at' => null, 'approved_at' => null]);
                return response()->json(['message' => 'The source content changed. The translation now requires review.'], 409);
            }
        }

        $translation->load('recipe.ingredients.ingredient', 'ingredientUnits');
        $translation->update([
            'status' => 'approved',
            'content_hash' => $service->contentHash($translation),
            'reviewed_by_admin_id' => $request->user()->id,
            'reviewed_at' => now(),
            'approved_at' => now(),
        ]);

        return response()->json(['translation' => $translation->fresh(), 'message' => 'Translation approved.']);
    }

    public function reject(Request $request, Recipe $recipe, string $locale): JsonResponse
    {
        $this->assertLocale($locale);
        $data = $request->validate(['review_notes' => ['required', 'string', 'max:5000']]);
        $translation = $recipe->translations()->where('locale', $locale)->firstOrFail();
        abort_unless($translation->status === 'pending_review', 409, 'Only pending translations can be rejected.');
        $translation->update([
            'status' => 'rejected',
            'reviewed_by_admin_id' => $request->user()->id,
            'reviewed_at' => now(),
            'approved_at' => null,
            'review_notes' => $data['review_notes'],
        ]);

        return response()->json(['translation' => $translation->fresh(), 'message' => 'Translation rejected.']);
    }

    private function translationContentChanged(Recipe $recipe, RecipeTranslation $existing, array $nextText, array $unitData): bool
    {
        $noteColumn = $existing->locale === 'ar' ? 'notes_ar' : 'notes';
        $currentUnits = $existing->ingredientUnits()->get()->keyBy('recipe_ingredient_id');
        $lines = $recipe->ingredients()->get()->keyBy('id');
        $current = [];
        foreach ($lines as $line) {
            $current[] = [
                'id' => (int) $line->id,
                'unit_label' => $currentUnits->get($line->id)?->unit_label,
                'notes' => $line->{$noteColumn},
            ];
        }
        $next = collect($unitData)->map(fn ($row) => [
            'id' => (int) $row['recipe_ingredient_id'],
            'unit_label' => $row['unit_label'],
            'notes' => $row['notes'],
        ])->sortBy('id')->values()->all();

        return RecipeTranslation::hashContent([
            'text' => ['title' => $existing->title, 'description' => $existing->description, 'instructions' => $existing->instructions, 'nutrition_note' => $existing->nutrition_note],
            'lines' => $current,
        ]) !== RecipeTranslation::hashContent(['text' => $nextText, 'lines' => $next]);
    }

    private function assertComplete(RecipeTranslation $translation, Recipe $recipe): void
    {
        if (! $this->hasUsableSourceText($translation->title) || ! $this->hasUsableSourceText($translation->description)
            || ! $this->hasUsableSourceText($translation->instructions)) {
            throw ValidationException::withMessages(['content' => 'Add a title, description, and instructions before review.']);
        }
        if (! in_array($translation->content_source, ['original', 'manual', 'AI'], true) || ! in_array($translation->source_locale, ['ar', 'en'], true)) {
            throw ValidationException::withMessages(['source' => 'Record the content source and verified source language before review.']);
        }
        if ($translation->source_locale !== $translation->locale && ! $translation->source_translation_id) {
            throw ValidationException::withMessages(['source_translation_id' => 'Link the source translation before review.']);
        }

        $lineIds = $recipe->ingredients()->pluck('id')->map(fn ($id) => (int) $id)->all();
        $unitRows = $translation->ingredientUnits()->get()->keyBy('recipe_ingredient_id');
        foreach ($lineIds as $id) {
            if (! filled($unitRows->get($id)?->unit_label)) {
                throw ValidationException::withMessages(['ingredient_units' => 'Add a localized unit label for every recipe ingredient.']);
            }
        }
    }

    private function invalidateDependents(RecipeTranslation $source, string $newHash): void
    {
        RecipeTranslation::query()
            ->where('source_translation_id', $source->id)
            ->where('id', '!=', $source->id)
            ->where(fn ($query) => $query->whereNull('source_content_hash')->orWhere('source_content_hash', '!=', $newHash))
            ->update([
                'status' => 'needs_review',
                'approved_at' => null,
                'reviewed_at' => null,
                'reviewed_by_admin_id' => null,
                'updated_at' => now(),
            ]);
    }

    private function assertLocale(string $locale): void
    {
        abort_unless(in_array($locale, RecipeTranslation::LOCALES, true), 404);
    }

    private function hasUsableSourceText(?string $text): bool
    {
        preg_match_all('/\p{L}/u', mb_strtolower($text ?? ''), $matches);

        return count(array_unique($matches[0])) > 1;
    }

    private function validTranslationProposal(array $proposal, array $sourceLines): bool
    {
        foreach (['title', 'description', 'instructions', 'nutrition_note'] as $field) {
            if (! is_string($proposal[$field] ?? null) || mb_strlen($proposal[$field]) > match ($field) { 'title' => 255, 'instructions' => 30000, default => 15000 }) return false;
        }
        if (! $this->hasUsableSourceText($proposal['title']) || ! $this->hasUsableSourceText($proposal['description'])
            || ! $this->hasUsableSourceText($proposal['instructions']) || ! is_array($proposal['ingredient_units'] ?? null)) return false;
        if (count($proposal['ingredient_units']) !== count($sourceLines)) return false;
        foreach ($sourceLines as $index => $line) {
            $candidate = $proposal['ingredient_units'][$index] ?? null;
            if (! is_array($candidate)
                || (int) ($candidate['recipe_ingredient_id'] ?? 0) !== $line['recipe_ingredient_id']
                || ! is_string($candidate['unit_label'] ?? null) || trim($candidate['unit_label']) === '' || mb_strlen($candidate['unit_label']) > 255
                || ! is_string($candidate['notes'] ?? null) || mb_strlen($candidate['notes']) > 5000) return false;
        }

        return true;
    }

    private function sameNumericTokens(string $source, string $target): bool
    {
        $normalize = static function (string $text): array {
            $text = strtr($text, ['٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9','٫'=>'.']);
            preg_match_all('/\d+(?:[.,]\d+)?/u', $text, $matches);
            $values = array_map(static fn ($value) => str_replace(',', '.', $value), $matches[0]);
            sort($values);
            return $values;
        };

        return $normalize($source) === $normalize($target);
    }
}
