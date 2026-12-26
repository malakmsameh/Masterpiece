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

        $groups = $request->validate([
            'groups' => ['sometimes', 'string', 'max:160'],
        ])['groups'] ?? null;
        $groupNames = $groups === null
            ? ['categories', 'ingredients', 'tags', 'allergies', 'dietary_preferences', 'meal_types']
            : array_values(array_unique(array_filter(array_map('trim', explode(',', $groups)))));
        $allowedGroups = ['categories', 'ingredients', 'tags', 'allergies', 'dietary_preferences', 'meal_types'];
        abort_if(array_diff($groupNames, $allowedGroups), 422, 'One or more lookup groups are not supported.');

        $payload = ['locale' => $locale];
        if (in_array('categories', $groupNames, true)) {
            $payload['categories'] = Category::query()->orderBy($nameField)->get(['id', $nameField])->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'locale' => $locale]);
        }
        if (in_array('ingredients', $groupNames, true)) {
            $payload['ingredients'] = Ingredient::query()->orderBy($nameField)->get([
                'id', $nameField, 'default_unit', 'calories_per_100g', 'protein_per_100g',
                'carbohydrates_per_100g', 'fat_per_100g', 'fiber_per_100g',
            ])->map(fn ($row) => [
                'id' => $row->id, 'name' => $row->{$nameField}, 'default_unit' => $row->default_unit,
                'calories_per_100g' => $row->calories_per_100g, 'protein_per_100g' => $row->protein_per_100g,
                'carbohydrates_per_100g' => $row->carbohydrates_per_100g, 'fat_per_100g' => $row->fat_per_100g,
                'fiber_per_100g' => $row->fiber_per_100g, 'locale' => $locale,
            ]);
        }
        if (in_array('tags', $groupNames, true)) {
            $payload['tags'] = Tag::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', 'color'])
                ->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'slug' => $row->slug, 'color' => $row->color, 'locale' => $locale]);
        }
        if (in_array('allergies', $groupNames, true)) {
            $payload['allergies'] = Allergy::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', $descriptionField, 'icon'])
                ->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'slug' => $row->slug, 'description' => $row->{$descriptionField}, 'icon' => $row->icon, 'locale' => $locale]);
        }
        if (in_array('dietary_preferences', $groupNames, true)) {
            $payload['dietary_preferences'] = DietaryPreference::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', $descriptionField, 'icon'])
                ->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'slug' => $row->slug, 'description' => $row->{$descriptionField}, 'icon' => $row->icon, 'locale' => $locale]);
        }
        if (in_array('meal_types', $groupNames, true)) {
            $payload['meal_types'] = MealType::query()->where('is_active', true)->orderBy('sort_order')->orderBy($nameField)->get(['id', $nameField, 'slug', 'sort_order'])
                ->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$nameField}, 'slug' => $row->slug, 'sort_order' => $row->sort_order, 'locale' => $locale]);
        }

        return response()->json($payload);
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $descriptionField = $locale === 'ar' ? 'description_ar' : 'description';
        return response()->json([
            'locale' => $locale,
            'categories' => Category::query()->orderBy($nameField)->get(['id', $nameField, $descriptionField])->map(fn ($row) => ['id'=>$row->id,'name'=>$row->{$nameField},'description'=>$row->{$descriptionField},'locale'=>$locale]),
            'ingredients' => Ingredient::query()->orderBy($nameField)->get(['id', $nameField, 'default_unit', 'calories_per_100g', 'protein_per_100g', 'carbohydrates_per_100g', 'fat_per_100g', 'fiber_per_100g'])->map(fn ($row) => ['id'=>$row->id,'name'=>$row->{$nameField},'locale'=>$locale,'default_unit'=>$row->default_unit,'calories_per_100g'=>$row->calories_per_100g,'protein_per_100g'=>$row->protein_per_100g,'carbohydrates_per_100g'=>$row->carbohydrates_per_100g,'fat_per_100g'=>$row->fat_per_100g,'fiber_per_100g'=>$row->fiber_per_100g]),
            'tags' => Tag::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', 'color'])->map(fn ($row) => ['id'=>$row->id,'name'=>$row->{$nameField},'locale'=>$locale,'slug'=>$row->slug,'color'=>$row->color]),
            'allergies' => Allergy::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', $descriptionField, 'icon'])->map(fn ($row) => ['id'=>$row->id,'name'=>$row->{$nameField},'locale'=>$locale,'slug'=>$row->slug,'description'=>$row->{$descriptionField},'icon'=>$row->icon]),
            'dietary_preferences' => DietaryPreference::query()->where('is_active', true)->orderBy($nameField)->get(['id', $nameField, 'slug', $descriptionField, 'icon'])->map(fn ($row) => ['id'=>$row->id,'name'=>$row->{$nameField},'locale'=>$locale,'slug'=>$row->slug,'description'=>$row->{$descriptionField},'icon'=>$row->icon]),
            'meal_types' => MealType::query()->where('is_active', true)->orderBy('sort_order')->orderBy($nameField)->get(['id', $nameField, 'slug', 'sort_order'])->map(fn ($row) => ['id'=>$row->id,'name'=>$row->{$nameField},'locale'=>$locale,'slug'=>$row->slug,'sort_order'=>$row->sort_order]),
        ]);
    }
}
