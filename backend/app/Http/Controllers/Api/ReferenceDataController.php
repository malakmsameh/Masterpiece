<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Allergy;
use App\Models\Category;
use App\Models\DietaryPreference;
use App\Models\Ingredient;
use App\Models\MealType;
use App\Models\Tag;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReferenceDataController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $descriptionField = $locale === 'ar' ? 'description_ar' : 'description';

        return response()->json([
            'locale' => $locale,
            'categories' => Category::query()->orderBy($nameField)->get(['id', $nameField])->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'locale' => $locale]),
            'ingredients' => Ingredient::query()->orderBy($nameField)->get([
                'id', $nameField, 'default_unit', 'calories_per_100g', 'protein_per_100g',
                'carbohydrates_per_100g', 'fat_per_100g', 'fiber_per_100g',
            ])->map(fn ($row) => [
                'id' => $row->id, 'name' => $row->{$nameField}, 'default_unit' => $row->default_unit,
                'calories_per_100g' => $row->calories_per_100g, 'protein_per_100g' => $row->protein_per_100g,
                'carbohydrates_per_100g' => $row->carbohydrates_per_100g, 'fat_per_100g' => $row->fat_per_100g,
                'fiber_per_100g' => $row->fiber_per_100g, 'locale' => $locale,
            ]),
            'tags' => Tag::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', 'color'])
                ->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'slug' => $row->slug, 'color' => $row->color, 'locale' => $locale]),
            'allergies' => Allergy::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', $descriptionField, 'icon'])
                ->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'slug' => $row->slug, 'description' => $row->{$descriptionField}, 'icon' => $row->icon, 'locale' => $locale]),
            'dietary_preferences' => DietaryPreference::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', $descriptionField, 'icon'])
                ->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'slug' => $row->slug, 'description' => $row->{$descriptionField}, 'icon' => $row->icon, 'locale' => $locale]),
            'meal_types' => MealType::query()->where('is_active', true)->orderBy('sort_order')->orderBy($nameField)->get(['id', $nameField, 'slug', 'sort_order'])
                ->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'slug' => $row->slug, 'sort_order' => $row->sort_order, 'locale' => $locale]),
        ]);
    }

    public function adminIndex(): JsonResponse
    {
        return response()->json([
            'categories' => Category::query()->orderBy('name')->get(['id', 'name', 'name_ar', 'description', 'description_ar']),
            'ingredients' => Ingredient::query()->orderBy('name')->get(['id', 'name', 'name_ar', 'default_unit', 'calories_per_100g', 'protein_per_100g', 'carbohydrates_per_100g', 'fat_per_100g', 'fiber_per_100g']),
            'tags' => Tag::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'name_ar', 'slug', 'color']),
            'allergies' => Allergy::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'name_ar', 'slug', 'description', 'description_ar', 'icon']),
            'dietary_preferences' => DietaryPreference::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'name_ar', 'slug', 'description', 'description_ar', 'icon']),
            'meal_types' => MealType::query()->where('is_active', true)->orderBy('sort_order')->orderBy('name')->get(['id', 'name', 'name_ar', 'slug', 'sort_order']),
        ]);
    }
}
