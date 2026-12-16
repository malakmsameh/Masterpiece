<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ingredient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserDislikedIngredientController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(['ingredients' => $request->user()->dislikedIngredients()->orderBy('name')->get(['ingredients.id', 'name', 'name_ar'])]);
    }

    public function sync(Request $request): JsonResponse
    {
        $data = $request->validate(['ingredient_ids' => ['present', 'array', 'max:200'], 'ingredient_ids.*' => ['integer', 'distinct', 'exists:ingredients,id']]);
        $request->user()->dislikedIngredients()->sync($data['ingredient_ids']);
        return $this->index($request);
    }

    public function destroy(Request $request, Ingredient $ingredient): JsonResponse
    {
        $request->user()->dislikedIngredients()->detach($ingredient->id);
        return response()->json(['message' => 'Disliked ingredient removed.']);
    }
}
