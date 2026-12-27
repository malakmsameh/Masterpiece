<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Recipe;
use App\Services\RecipeTranslationService;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserSavedRecipeApiController extends Controller
{
    public function show(Request $request, Recipe $recipe): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $available = $recipe->status === 'published' && $recipe->translations()->where('locale', $locale)->where('status', 'approved')->exists();
        return response()->json([
            'saved' => $available && $request->user()->savedRecipes()->where('recipe_id', $recipe->id)->exists(),
        ]);
    }

    public function index(Request $request, RecipeTranslationService $presenter): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $eligible = fn ($query) => $query->where('status', 'published')->whereHas('translations', fn ($translations) => $translations->where('locale', $locale)->where('status', 'approved'));
        $favorites = $request->user()->savedRecipes()
            ->whereHas('recipe', $eligible)
            ->with([
                'recipe' => $eligible,
                'recipe.translations' => fn ($translations) => $translations->where('locale', $locale)->where('status', 'approved')->with('ingredientUnits'),
                'recipe.category', 'recipe.ingredients.ingredient', 'recipe.tags', 'recipe.mealTypes', 'recipe.dietaryPreferences',
            ])
            ->latest()
            ->paginate(10);

        $favorites->getCollection()->transform(function ($saved) use ($presenter) {
            return $presenter->publicPayload($saved->recipe, $saved->recipe->translations->first());
        });

        return response()->json($favorites);
    }

    public function store(Request $request, Recipe $recipe): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        abort_unless($recipe->status === 'published' && $recipe->translations()->where('locale', $locale)->where('status', 'approved')->exists(), 404);
        $request->user()->savedRecipes()->firstOrCreate(['recipe_id' => $recipe->id]);

        return response()->json(['message' => 'Recipe saved.', 'saved' => true]);
    }

    public function destroy(Request $request, Recipe $recipe): JsonResponse
    {
        $request->user()->savedRecipes()->where('recipe_id', $recipe->id)->delete();

        return response()->json(['message' => 'Recipe removed from favorites.', 'saved' => false]);
    }
}
