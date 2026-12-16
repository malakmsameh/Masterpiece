<?php

namespace App\Services;

use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Models\RecipeTranslation;
use Illuminate\Support\Collection;

class RecipeTranslationService
{
    public function contentBundle(RecipeTranslation $translation): array
    {
        $translation->loadMissing('recipe.ingredients.ingredient', 'ingredientUnits');
        $units = $translation->ingredientUnits->keyBy('recipe_ingredient_id');

        return [
            'title' => $translation->title,
            'description' => $translation->description,
            'instructions' => $translation->instructions,
            'nutrition_note' => $translation->nutrition_note,
            'ingredients' => $translation->recipe->ingredients->map(function (RecipeIngredient $line) use ($translation, $units): array {
                $noteColumn = $translation->locale === 'ar' ? 'notes_ar' : 'notes';

                return [
                    'ingredient_id' => (int) $line->ingredient_id,
                    'name' => $line->ingredient?->{$translation->locale === 'ar' ? 'name_ar' : 'name'},
                    'quantity' => $line->quantity,
                    'quantity_grams' => $line->quantity_grams,
                    'unit' => $line->unit,
                    'unit_label' => $units->get($line->id)?->unit_label,
                    'notes' => $line->{$noteColumn},
                ];
            })->values()->all(),
        ];
    }

    public function contentHash(RecipeTranslation $translation): string
    {
        return RecipeTranslation::hashContent($this->contentBundle($translation));
    }

    public function sourceSnapshot(RecipeTranslation $translation): array
    {
        return $this->contentBundle($translation);
    }

    public function publicPayload(Recipe $recipe, RecipeTranslation $translation): array
    {
        $locale = $translation->locale;
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $units = $translation->ingredientUnits->keyBy('recipe_ingredient_id');

        return [
            'id' => $recipe->id,
            'locale' => $locale,
            'title' => $translation->title,
            'description' => $translation->description,
            'instructions' => $translation->instructions,
            'nutrition_note' => $translation->nutrition_note,
            'image' => $recipe->image,
            'source_url' => $recipe->source_url,
            'video_url' => $recipe->video_url,
            'preparation_time' => $recipe->preparation_time,
            'cooking_time' => $recipe->cooking_time,
            'servings' => $recipe->servings,
            'calories_per_serving' => $recipe->calories_per_serving,
            'protein_per_serving' => $recipe->protein_per_serving,
            'carbs_per_serving' => $recipe->carbs_per_serving,
            'fat_per_serving' => $recipe->fat_per_serving,
            'fiber_per_serving' => $recipe->fiber_per_serving,
            'nutrition_status' => $recipe->nutrition_status,
            'difficulty' => $recipe->difficulty,
            'category' => $recipe->category ? [
                'id' => $recipe->category->id,
                'name' => $recipe->category->{$nameField},
                'locale' => $locale,
            ] : null,
            'ingredients' => $recipe->ingredients->map(function (RecipeIngredient $line) use ($locale, $nameField, $units): array {
                $ingredient = $line->ingredient;
                $unit = $units->get($line->id);

                return [
                    'id' => $line->id,
                    'ingredient_id' => $line->ingredient_id,
                    'name' => $ingredient?->{$nameField},
                    'quantity' => $line->quantity,
                    'quantity_grams' => $line->quantity_grams,
                    'unit' => $unit?->unit_label,
                    'notes' => $line->{$locale === 'ar' ? 'notes_ar' : 'notes'},
                    'calories_per_100g' => $ingredient?->calories_per_100g,
                    'protein_per_100g' => $ingredient?->protein_per_100g,
                    'carbohydrates_per_100g' => $ingredient?->carbohydrates_per_100g,
                    'fat_per_100g' => $ingredient?->fat_per_100g,
                    'fiber_per_100g' => $ingredient?->fiber_per_100g,
                ];
            })->values()->all(),
            'tags' => $this->localizedLabels($recipe->tags, $nameField, $locale),
            'meal_types' => $this->localizedLabels($recipe->mealTypes, $nameField, $locale),
            'dietary_preferences' => $this->localizedLabels($recipe->dietaryPreferences, $nameField, $locale),
        ];
    }

    private function localizedLabels(Collection $rows, string $nameField, string $locale): array
    {
        return $rows->map(fn ($row): array => [
            'id' => $row->id,
            'name' => $row->{$nameField},
            'locale' => $locale,
            'slug' => $row->slug ?? null,
        ])->values()->all();
    }
}
