<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Recipe;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserSavedRecipeApiController extends Controller
{
    public function show(Request $request, Recipe $recipe): JsonResponse
    {
        return response()->json([
            'saved' => $request->user()->savedRecipes()->where('recipe_id', $recipe->id)->exists(),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $favorites = $request->user()->savedRecipes()
            ->whereHas('recipe', fn ($query) => $query->where('status', 'published'))
            ->with(['recipe.category', 'recipe.mealTypes', 'recipe.dietaryPreferences'])
            ->latest()
            ->paginate(10);

        $favorites->getCollection()->transform(fn ($saved) => $saved->recipe);

        return response()->json($favorites);
    }

    public function store(Request $request, Recipe $recipe): JsonResponse
    {
        abort_unless($recipe->status === 'published', 404);
        $request->user()->savedRecipes()->firstOrCreate(['recipe_id' => $recipe->id]);

        return response()->json(['message' => 'Recipe saved.', 'saved' => true]);
    }

    public function destroy(Request $request, Recipe $recipe): JsonResponse
    {
        $request->user()->savedRecipes()->where('recipe_id', $recipe->id)->delete();

        return response()->json(['message' => 'Recipe removed from favorites.', 'saved' => false]);
    }
}
