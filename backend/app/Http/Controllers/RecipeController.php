<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Recipe;
use App\Models\RecipeTranslation;
use App\Services\RecipeTranslationService;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecipeController extends Controller
{
    public function categories(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $descriptionField = $locale === 'ar' ? 'description_ar' : 'description';
        $page = Category::query()->orderBy($nameField)->paginate(10)->withQueryString();
        $page->getCollection()->transform(fn (Category $category): array => [
            'id' => $category->id,
            'name' => $category->{$nameField},
            'description' => $category->{$descriptionField},
            'image' => $category->image,
            'locale' => $locale,
        ]);

        return response()->json($page);
    }

    public function index(Request $request, RecipeTranslationService $presenter): JsonResponse
    {
        $filters = $request->validate([
            'locale' => ['sometimes', 'required', 'string', 'in:ar,en'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['nullable', 'string', 'max:255'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'difficulty' => ['nullable', 'in:easy,medium,hard'],
            'min_calories' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'max_calories' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'tag_id' => ['nullable', 'integer', 'exists:tags,id'],
            'meal_type_id' => ['nullable', 'integer', 'exists:meal_types,id'],
            'dietary_preference_id' => ['nullable', 'integer', 'exists:dietary_preferences,id'],
        ]);
        $locale = $filters['locale'] ?? RecipeLocale::fromRequest($request);
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $translationQuery = fn ($query) => $query->where('locale', $locale)->where('status', 'approved');

        $query = Recipe::query()
            ->where('status', 'published')
            ->whereHas('translations', $translationQuery)
            ->with([
                'translations' => fn ($translations) => $translationQuery($translations)->with('ingredientUnits'),
                'category', 'ingredients.ingredient', 'tags', 'mealTypes', 'dietaryPreferences',
            ]);

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($builder) use ($search, $locale, $nameField): void {
                $builder->whereHas('translations', fn ($translations) => $translations
                    ->where('locale', $locale)
                    ->where('status', 'approved')
                    ->where(fn ($text) => $text->where('title', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")))
                    ->orWhereHas('ingredients.ingredient', fn ($ingredients) => $ingredients->where($nameField, 'like', "%{$search}%"))
                    ->orWhereHas('category', fn ($categories) => $categories->where($nameField, 'like', "%{$search}%"))
                    ->orWhereHas('tags', fn ($tags) => $tags->where($nameField, 'like', "%{$search}%"))
                    ->orWhereHas('mealTypes', fn ($mealTypes) => $mealTypes->where($nameField, 'like', "%{$search}%"))
                    ->orWhereHas('dietaryPreferences', fn ($preferences) => $preferences->where($nameField, 'like', "%{$search}%"));
            });
        }

        foreach (['category_id', 'difficulty'] as $filter) {
            if (isset($filters[$filter])) $query->where($filter, $filters[$filter]);
        }
        if (isset($filters['min_calories'])) $query->where('calories_per_serving', '>=', $filters['min_calories']);
        if (isset($filters['max_calories'])) $query->where('calories_per_serving', '<=', $filters['max_calories']);
        foreach (['tag_id' => 'tags', 'meal_type_id' => 'mealTypes', 'dietary_preference_id' => 'dietaryPreferences'] as $filter => $relation) {
            if (isset($filters[$filter])) $query->whereHas($relation, fn ($related) => $related->whereKey($filters[$filter]));
        }

        $page = $query->orderByDesc('id')->paginate($filters['per_page'] ?? 10)->withQueryString();
        $page->getCollection()->transform(function (Recipe $recipe) use ($presenter): array {
            /** @var RecipeTranslation|null $translation */
            $translation = $recipe->translations->first();

            return $translation ? $presenter->publicPayload($recipe, $translation) : [];
        });

        return response()->json($page);
    }

    public function show(Request $request, Recipe $recipe, RecipeTranslationService $presenter): JsonResponse
    {
        abort_unless($recipe->status === 'published', 404);
        $locale = RecipeLocale::fromRequest($request);
        $translation = $recipe->translations()
            ->where('locale', $locale)
            ->where('status', 'approved')
            ->with('ingredientUnits')
            ->first();
        abort_unless($translation, 404);

        $recipe->load(['category', 'ingredients.ingredient', 'tags', 'mealTypes', 'dietaryPreferences']);

        $response = ['recipe' => $presenter->publicPayload($recipe, $translation)];
        $options = $request->validate(['portions' => ['sometimes', 'required', 'numeric', 'min:0.25', 'max:100']]);
        if (isset($options['portions'])) {
            $portions = (float) $options['portions'];
            $response['portion'] = [
                'servings' => $portions,
                'nutrition' => app(\App\Services\RecipeNutrition::class)->calculate($recipe, $portions),
            ];
        }

        return response()->json($response);
    }
}
