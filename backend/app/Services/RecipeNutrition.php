<?php

namespace App\Services;

use App\Models\Recipe;
use InvalidArgumentException;

final class RecipeNutrition
{
    private const FIELDS = [
        'calories' => 'calories_per_100g',
        'protein' => 'protein_per_100g',
        'carbs' => 'carbohydrates_per_100g',
        'fat' => 'fat_per_100g',
        'fiber' => 'fiber_per_100g',
    ];

    public function calculate(Recipe $recipe, float $portions = 1): array
    {
        if (! is_finite($portions) || $portions < 0.25 || $portions > 100 || $recipe->servings < 1) {
            throw new InvalidArgumentException('Invalid serving count.');
        }

        $lines = $recipe->loadMissing('ingredients.ingredient')->ingredients;
        $batch = $perServing = $portion = [];
        foreach (self::FIELDS as $key => $field) {
            $total = 0;
            $complete = $lines->isNotEmpty();
            foreach ($lines as $line) {
                $grams = $line->quantity_grams;
                $value = $line->ingredient?->{$field};
                if ($grams === null || ! is_finite($grams) || $grams <= 0 ||
                    $value === null || ! is_finite($value) || $value < 0) {
                    $complete = false;
                    break;
                }
                $total += $value * $grams / 100;
            }

            $batch[$key] = $complete ? round($total, 2) : null;
            $perServing[$key] = $complete ? round($total / $recipe->servings, 2) : null;
            $portion[$key] = $complete ? round($total / $recipe->servings * $portions, 2) : null;
        }

        return ['batch' => $batch, 'per_serving' => $perServing, 'portion' => $portion];
    }
}
