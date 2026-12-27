<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ingredient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Support\RecipeLocale;

class UserDislikedIngredientController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $field = $locale === 'ar' ? 'name_ar' : 'name';
        $rows = $request->user()->dislikedIngredients()->orderBy($field)->get(['ingredients.id', 'name', 'name_ar']);
        return response()->json(['locale' => $locale, 'ingredients' => $rows->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$field}, 'locale' => $locale])]);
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
        return response()->json(['message' => RecipeLocale::fromRequest($request) === 'ar' ? 'تمت إزالة المكوّن من قائمة المكونات غير المرغوبة.' : 'Disliked ingredient removed.']);
    }
}
