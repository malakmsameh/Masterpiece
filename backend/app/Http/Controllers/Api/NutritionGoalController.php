<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Recipe;
use App\Services\AdultEnergyEstimate;
use App\Services\RecipeNutrition;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class NutritionGoalController extends Controller
{
    public function __invoke(Request $request, AdultEnergyEstimate $energy, RecipeNutrition $nutrition): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $data = $request->validate([
            'adult_confirmation' => ['required', 'accepted'],
            'age' => ['required', 'integer', 'between:20,78'],
            'height' => ['required', 'numeric', 'between:120,230'],
            'weight' => ['required', 'numeric', 'between:35,250'],
            'sex' => ['required', Rule::in(['female', 'male'])],
            'activity' => ['required', Rule::in(array_keys(AdultEnergyEstimate::ACTIVITY))],
            'goal' => ['required', Rule::in(['lose', 'maintain', 'gain', 'bulk'])],
            'target' => ['nullable', 'integer', 'between:800,6000'],
        ]);
        $user = $request->user();
        if ($user->date_of_birth && \Illuminate\Support\Carbon::parse($user->date_of_birth)->age < 20) {
            abort(422, $locale === 'ar' ? 'هذه الحاسبة للبالغين من عمر ٢٠ سنة.' : 'This calculator is for adults aged 20 and older.');
        }
        $estimate = $energy->calculate((int) $data['age'], (float) $data['height'], (float) $data['weight'], $data['sex'], $data['activity']);
        $target = $data['target'] ?? null;
        if ($target === null || $user->allergies()->exists()) {
            return response()->json(['estimate' => $estimate, 'recipes' => []]);
        }

        $mealBudget = $target / 4;
        $excluded = $user->dislikedIngredients()->pluck('ingredients.id');
        $preferences = $user->dietaryPreferences()->pluck('dietary_preferences.id');
        $candidates = Recipe::query()->where('status', 'published')->where('servings', '>', 0)
            ->whereNotNull('calories_per_serving')
            ->with(['ingredients.ingredient', 'translations' => fn ($query) => $query->where('locale', $locale)->where('status', 'approved')])
            ->whereHas('translations', fn ($query) => $query->where('locale', $locale)->where('status', 'approved'))
            ->whereDoesntHave('ingredients', fn ($query) => $query->whereIn('ingredient_id', $excluded));
        foreach ($preferences as $preference) {
            $candidates->whereHas('dietaryPreferences', fn ($query) => $query->whereKey($preference));
        }

        $recipes = $candidates->latest('id')->limit(60)->get()->map(function (Recipe $recipe) use ($nutrition, $mealBudget, $data) {
            $base = $nutrition->calculate($recipe)['per_serving'];
            if (! $base['calories'] || in_array(null, array_intersect_key($base, array_flip(['protein', 'carbs', 'fat'])), true)) return null;
            $ideal = $mealBudget / $base['calories'];
            $servings = max(0.5, min(2.0, round($ideal * 4) / 4));
            $portion = $nutrition->calculate($recipe, $servings)['portion'];
            $score = match ($data['goal']) {
                'bulk' => -$portion['protein'],
                'lose' => $base['calories'],
                'gain' => -$base['calories'],
                default => abs($portion['calories'] - $mealBudget),
            };
            return ['id' => $recipe->id, 'title' => $recipe->translations->first()->title,
                'servings' => $servings, 'nutrition' => $portion, 'score' => $score];
        })->filter()->sortBy('score')->take(3)->values()->map(function ($recipe) {
            unset($recipe['score']);
            return $recipe;
        });

        return response()->json(['estimate' => $estimate, 'recipes' => $recipes]);
    }
}
