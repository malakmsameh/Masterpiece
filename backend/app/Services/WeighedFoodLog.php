<?php

namespace App\Services;

use App\Models\Ingredient;
use Illuminate\Validation\ValidationException;

final class WeighedFoodLog
{
    private const NUTRIENTS = [
        'calories' => 'calories_per_100g',
        'protein' => 'protein_per_100g',
        'carbohydrates' => 'carbohydrates_per_100g',
        'fat' => 'fat_per_100g',
    ];

    public function calculate(array $items, string $locale): array
    {
        $ingredients = Ingredient::query()->whereKey(array_column($items, 'ingredient_id'))->get()->keyBy('id');
        $totals = array_fill_keys(array_keys(self::NUTRIENTS), 0);
        $rows = [];
        foreach ($items as $index => $item) {
            $ingredient = $ingredients->get($item['ingredient_id']);
            $grams = (float) $item['grams'];
            $basis = [];
            $portion = [];
            foreach (self::NUTRIENTS as $key => $field) {
                $value = $ingredient?->{$field};
                if ($value === null || ! is_finite($value) || $value < 0) {
                    throw ValidationException::withMessages(["items.$index.ingredient_id" => $locale === 'ar'
                        ? 'لا تتوفر قيم غذائية كاملة لهذا المكوّن.'
                        : 'Complete nutrition values are unavailable for this ingredient.']);
                }
                $basis[$key] = $value;
                $portion[$key] = round($grams * $value / 100, 2);
                $totals[$key] += $grams * $value / 100;
            }
            $rows[] = [
                'ingredient_id' => $ingredient->id, 'grams' => $grams,
                'ingredient_snapshot' => [
                    'name' => $ingredient->name, 'name_ar' => $ingredient->name_ar,
                    'per_100g' => $basis, 'nutrition' => $portion,
                    'reference' => $ingredient->nutrition_reference,
                ],
            ];
        }
        return ['items' => $rows, 'nutrition' => array_map(fn ($value) => round($value, 2), $totals)];
    }
}
