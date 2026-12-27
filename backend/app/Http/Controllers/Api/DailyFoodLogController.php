<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DailyFoodLog;
use App\Models\Recipe;
use App\Services\RecipeTranslationService;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DailyFoodLogController extends Controller
{
    public function index(Request $request, RecipeTranslationService $presenter): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $filters = $request->validate(['date' => ['nullable', 'date'], 'from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        $query = $request->user()->foodLogs()->with(['recipe', 'mealType']);
        if (isset($filters['date'])) $query->whereDate('consumed_at', $filters['date']);
        if (isset($filters['from'])) $query->whereDate('consumed_at', '>=', $filters['from']);
        if (isset($filters['to'])) $query->whereDate('consumed_at', '<=', $filters['to']);
        $logs = $query->orderByDesc('consumed_at')->get()->map(fn (DailyFoodLog $log) => $this->localizedLog($log, $locale, $presenter));
        return response()->json(['logs' => $logs]);
    }

    public function store(Request $request, RecipeTranslationService $presenter): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $data = $this->validated($request);
        $this->assertRecipeAvailable($data['recipe_id'] ?? null, $locale);
        $log = $request->user()->foodLogs()->create($data)->load(['recipe', 'mealType']);
        return response()->json(['log' => $this->localizedLog($log, $locale, $presenter)], 201);
    }

    public function update(Request $request, DailyFoodLog $foodLog, RecipeTranslationService $presenter): JsonResponse
    {
        abort_unless($foodLog->user_id === $request->user()->id, 404);
        $locale = RecipeLocale::fromRequest($request);
        $data = $this->validated($request, true);
        if (array_key_exists('recipe_id', $data)) $this->assertRecipeAvailable($data['recipe_id'], $locale);
        $foodLog->update($data);
        return response()->json(['log' => $this->localizedLog($foodLog->fresh()->load(['recipe', 'mealType']), $locale, $presenter)]);
    }

    public function destroy(Request $request, DailyFoodLog $foodLog): JsonResponse
    {
        abort_unless($foodLog->user_id === $request->user()->id, 404);
        $foodLog->delete();
        return response()->json(['message' => 'Food log deleted.']);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';
        return $request->validate([
            'recipe_id' => ['sometimes', 'nullable', 'integer', Rule::exists('recipes', 'id')->where('status', 'published')],
            'meal_type_id' => ['sometimes', 'nullable', 'integer', 'exists:meal_types,id'],
            'consumed_at' => [$required, 'date'], 'servings' => [$required, 'numeric', 'min:0.25', 'max:100'],
            'calories' => [$required, 'numeric', 'min:0', 'max:100000'], 'protein' => ['sometimes', 'numeric', 'min:0', 'max:10000'],
            'carbohydrates' => ['sometimes', 'numeric', 'min:0', 'max:10000'], 'fat' => ['sometimes', 'numeric', 'min:0', 'max:10000'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);
    }

    private function assertRecipeAvailable($recipeId, string $locale): void
    {
        if ($recipeId === null) return;
        $available = Recipe::query()->whereKey($recipeId)->where('status', 'published')
            ->whereHas('translations', fn ($translations) => $translations->where('locale', $locale)->where('status', 'approved'))
            ->exists();
        if (! $available) abort(422, 'The selected recipe is not available in the chosen language.');
    }

    private function localizedLog(DailyFoodLog $log, string $locale, RecipeTranslationService $presenter): array
    {
        $row = $log->toArray();
        $recipe = $log->recipe;
        $translation = $recipe?->translations()->where('locale', $locale)->where('status', 'approved')->with('ingredientUnits')->first();
        if ($recipe && $translation && $recipe->status === 'published') {
            $recipe->load(['category', 'ingredients.ingredient', 'tags', 'mealTypes', 'dietaryPreferences']);
            $row['recipe'] = $presenter->publicPayload($recipe, $translation);
        } else {
            $row['recipe'] = null;
        }
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $row['meal_type'] = $log->mealType ? ['id' => $log->mealType->id, 'name' => $log->mealType->{$nameField}, 'locale' => $locale] : null;

        return $row;
    }
}
