<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreRecipeRequest;
use App\Http\Requests\Admin\UpdateRecipeRequest;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Models\RecipeIngredientTranslation;
use App\Models\RecipeTranslation;
use App\Services\RecipeTranslationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Support\RecipeLocale;

class RecipeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $titleField = $locale === 'ar' ? 'title_ar' : 'title';
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'search_all_locales' => ['sometimes', 'boolean'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'status' => ['nullable', 'in:draft,published'],
            'source_type' => ['nullable', 'in:admin,ai'],
            'translation_locale' => ['nullable', 'in:ar,en'],
            'translation_status' => ['nullable', 'in:draft,pending_review,approved,rejected,needs_review'],
            'difficulty' => ['nullable', 'in:easy,medium,hard'],
            'min_calories' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'max_calories' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'tag_id' => ['nullable', 'integer', 'exists:tags,id'],
            'meal_type_id' => ['nullable', 'integer', 'exists:meal_types,id'],
            'dietary_preference_id' => ['nullable', 'integer', 'exists:dietary_preferences,id'],
        ]);

        $query = Recipe::query()
            ->with(['category', 'ingredients.ingredient', 'tags', 'mealTypes', 'dietaryPreferences', 'translations:id,recipe_id,locale,status'])
            ->withCount('ingredients');

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($builder) use ($titleField, $search, $filters): void {
                $builder->where($titleField, 'like', "%{$search}%");
                if ($filters['search_all_locales'] ?? false) {
                    $otherTitleField = $titleField === 'title' ? 'title_ar' : 'title';
                    $builder->orWhere($otherTitleField, 'like', "%{$search}%")
                        ->orWhereHas('translations', fn ($translations) => $translations->where('title', 'like', "%{$search}%"));
                } else {
                    $locale = $titleField === 'title_ar' ? 'ar' : 'en';
                    $builder->orWhereHas('translations', fn ($translations) => $translations->where('locale', $locale)->where('title', 'like', "%{$search}%"));
                }
            });
        }

        foreach (['category_id', 'status', 'difficulty', 'source_type'] as $filter) {
            if (isset($filters[$filter])) {
                $query->where($filter, $filters[$filter]);
            }
        }

        if (isset($filters['translation_locale']) || isset($filters['translation_status'])) {
            $query->whereHas('translations', function ($translations) use ($filters): void {
                if (isset($filters['translation_locale'])) {
                    $translations->where('locale', $filters['translation_locale']);
                }
                if (isset($filters['translation_status'])) {
                    $translations->where('status', $filters['translation_status']);
                }
            });
        }

        if (isset($filters['min_calories'])) {
            $query->where('calories_per_serving', '>=', $filters['min_calories']);
        }

        if (isset($filters['max_calories'])) {
            $query->where('calories_per_serving', '<=', $filters['max_calories']);
        }

        foreach ([
            'tag_id' => 'tags',
            'meal_type_id' => 'mealTypes',
            'dietary_preference_id' => 'dietaryPreferences',
        ] as $filter => $relation) {
            if (isset($filters[$filter])) {
                $query->whereHas($relation, fn ($related) => $related->whereKey($filters[$filter]));
            }
        }

        return response()->json($query->orderByDesc('id')->paginate(10)->withQueryString());
    }

    public function store(StoreRecipeRequest $request): JsonResponse
    {
        $data = $request->validated();
        $locale = $data['locale'];
        if (($data['status'] ?? null) === 'published') {
            $this->requireTranslationReview($locale);
        }
        unset($data['locale']);
        foreach (['title', 'description', 'instructions'] as $field) {
            $data[$locale === 'ar' ? $field.'_ar' : $field] = $data[$field];
            $data[$locale === 'ar' ? $field : $field.'_ar'] = '';
        }
        $ingredients = $data['ingredients'];
        $tagIds = $data['tag_ids'] ?? [];
        $mealTypeIds = $data['meal_type_ids'] ?? [];
        $dietaryPreferenceIds = $data['dietary_preference_ids'] ?? [];
        unset($data['ingredients'], $data['tag_ids'], $data['meal_type_ids'], $data['dietary_preference_ids']);

        $recipe = DB::transaction(function () use ($data, $ingredients, $tagIds, $mealTypeIds, $dietaryPreferenceIds, $request, $locale): Recipe {
            $recipe = Recipe::create([
                ...$data,
                'admin_id' => $request->user()->id,
            ]);

            $recipe->ingredients()->createMany($ingredients);
            $recipe->tags()->sync($tagIds);
            $recipe->mealTypes()->sync($mealTypeIds);
            $recipe->dietaryPreferences()->sync($dietaryPreferenceIds);
            $this->createLegacyDraftTranslations($recipe, (int) $request->user()->id, $locale);

            return $recipe->load(['category', 'ingredients.ingredient', 'tags', 'mealTypes', 'dietaryPreferences']);
        });

        return response()->json([
            'message' => 'Recipe created successfully.',
            'recipe' => $recipe,
        ], 201);
    }

    public function show(Recipe $recipe): JsonResponse
    {
        return response()->json([
            'recipe' => $recipe->load(['category', 'admin:id,name', 'ingredients.ingredient', 'tags', 'mealTypes', 'dietaryPreferences'])
                ->loadCount('ratings'),
        ]);
    }

    public function update(UpdateRecipeRequest $request, Recipe $recipe): JsonResponse
    {
        $data = $request->validated();
        $locale = $data['locale'];
        unset($data['locale']);
        foreach (['title', 'description', 'instructions'] as $field) {
            if (array_key_exists($field, $data) && $locale === 'ar') {
                $data[$field.'_ar'] = $data[$field];
                unset($data[$field]);
            }
        }
        $ingredients = $data['ingredients'] ?? null;
        $tagIds = $data['tag_ids'] ?? null;
        $mealTypeIds = $data['meal_type_ids'] ?? null;
        $dietaryPreferenceIds = $data['dietary_preference_ids'] ?? null;
        unset($data['ingredients'], $data['tag_ids'], $data['meal_type_ids'], $data['dietary_preference_ids']);

        $recipe = DB::transaction(function () use ($data, $ingredients, $tagIds, $mealTypeIds, $dietaryPreferenceIds, $recipe, $locale): Recipe {
            $recipe = Recipe::query()->lockForUpdate()->findOrFail($recipe->id);
            $publishing = ($data['status'] ?? null) === 'published' && $recipe->status !== 'published';
            $textFields = $locale === 'ar' ? ['title_ar', 'description_ar', 'instructions_ar'] : ['title', 'description', 'instructions'];
            $legacyContentChanged = false;
            foreach ($textFields as $field) {
                if (array_key_exists($field, $data) && $recipe->{$field} !== $data[$field]) $legacyContentChanged = true;
            }
            $recipe->update($data);

            if ($ingredients !== null) {
                $legacyContentChanged = $this->syncRecipeIngredients($recipe, $ingredients) || $legacyContentChanged;
            }

            if ($tagIds !== null) {
                $recipe->tags()->sync($tagIds);
            }

            if ($mealTypeIds !== null) {
                $recipe->mealTypes()->sync($mealTypeIds);
            }

            if ($dietaryPreferenceIds !== null) {
                $recipe->dietaryPreferences()->sync($dietaryPreferenceIds);
            }

            if ($legacyContentChanged) {
                $changedTranslations = $recipe->translations()
                    ->where(function ($translations) use ($locale, $textFields, $ingredients): void {
                        if ($ingredients !== null) $translations->whereIn('locale', ['ar', 'en']);
                        else $translations->where(function ($matching) use ($locale) { $matching->where('locale', $locale)->orWhere('source_locale', $locale); });
                    })
                    ->whereIn('status', ['approved', 'pending_review'])
                    ->get();
                foreach ($changedTranslations as $translation) {
                    $translation->update([
                        'status' => 'needs_review',
                        'reviewed_by_admin_id' => null,
                        'reviewed_at' => null,
                        'approved_at' => null,
                    ]);
                    RecipeTranslation::query()->where('source_translation_id', $translation->id)
                        ->whereIn('status', ['approved', 'pending_review'])
                        ->update(['status' => 'needs_review', 'reviewed_by_admin_id' => null, 'reviewed_at' => null, 'approved_at' => null, 'updated_at' => now()]);
                }
            }

            if ($publishing && $recipe->translations()->whereIn('locale', ['ar', 'en'])
                ->where('status', 'approved')->distinct()->count('locale') !== 2) {
                $this->requireTranslationReview($locale);
            }

            return $recipe->fresh()->load(['category', 'ingredients.ingredient', 'tags', 'mealTypes', 'dietaryPreferences']);
        });

        return response()->json([
            'message' => 'Recipe updated successfully.',
            'recipe' => $recipe,
        ]);
    }

    public function destroy(Recipe $recipe): JsonResponse
    {
        $recipe->delete();

        return response()->json(['message' => 'Recipe deleted successfully.']);
    }

    private function requireTranslationReview(string $locale): never
    {
        throw ValidationException::withMessages(['status' => $locale === 'ar'
            ? 'اعتمدي الترجمتين العربية والإنجليزية قبل نشر الوصفة.'
            : 'Approve the Arabic and English translations before publishing the recipe.']);
    }

    private function syncRecipeIngredients(Recipe $recipe, array $ingredients): bool
    {
        $existing = $recipe->ingredients()->get()->keyBy('ingredient_id');
        $kept = [];
        $changed = false;

        foreach ($ingredients as $data) {
            $ingredientId = (int) $data['ingredient_id'];
            $kept[] = $ingredientId;
            $line = $existing->get($ingredientId);
            if (! $line) {
                $recipe->ingredients()->create($data);
                $changed = true;
                continue;
            }

            $attributes = [];
            foreach (['quantity', 'quantity_grams', 'unit', 'notes', 'notes_ar'] as $field) {
                if (array_key_exists($field, $data)) $attributes[$field] = $data[$field];
            }
            if (! array_key_exists('quantity_grams', $data)
                && ((float) $line->quantity !== (float) $data['quantity'] || (string) $line->unit !== (string) $data['unit'])) {
                $attributes['quantity_grams'] = null;
            }
            foreach ($attributes as $field => $value) {
                if ($line->{$field} != $value) $changed = true;
            }
            if ($attributes !== []) $line->fill($attributes)->save();
        }

        $removed = $existing->keys()->map(fn ($id) => (int) $id)->diff($kept);
        if ($removed->isNotEmpty()) {
            $recipe->ingredients()->whereIn('ingredient_id', $removed)->delete();
            $changed = true;
        }

        return $changed;
    }

    private function createLegacyDraftTranslations(Recipe $recipe, int $adminId, string $originalLocale): void
    {
        $service = app(RecipeTranslationService::class);
        foreach ([
            'en' => ['title' => 'title', 'description' => 'description', 'instructions' => 'instructions'],
            'ar' => ['title' => 'title_ar', 'description' => 'description_ar', 'instructions' => 'instructions_ar'],
        ] as $locale => $fields) {
            $translation = $recipe->translations()->create([
                'locale' => $locale,
                'title' => $recipe->{$fields['title']},
                'description' => $recipe->{$fields['description']},
                'instructions' => $recipe->{$fields['instructions']},
                'nutrition_note' => $locale === 'en' ? $recipe->nutrition_note : null,
                'status' => 'draft',
                'content_source' => $locale === $originalLocale ? 'original' : 'manual',
                'source_locale' => $locale,
                'created_by_admin_id' => $adminId,
            ]);

            foreach ($recipe->ingredients()->get() as $line) {
                RecipeIngredientTranslation::query()->create([
                    'recipe_translation_id' => $translation->id,
                    'recipe_ingredient_id' => $line->id,
                    'unit_label' => $locale === $originalLocale ? $line->unit : null,
                ]);
            }

            $translation->load('recipe.ingredients.ingredient', 'ingredientUnits');
            $translation->content_hash = $service->contentHash($translation);
            $translation->source_content_hash = $translation->content_hash;
            $translation->source_content_snapshot = $service->sourceSnapshot($translation);
            $translation->save();
        }
    }
}
