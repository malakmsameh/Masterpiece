<?php

namespace App\Services;

use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use Illuminate\Database\Eloquent\Collection;

final class GeneratedRecipeNutrition
{
    // Exact names only. Foods with materially different raw/cooked or product
    // values require an explicit match to the catalog reference.
    private const REFERENCES = [
        'cooked chickpeas' => 'chickpeas', 'حمص مسلوق' => 'chickpeas',
        'olive oil' => 'olive oil', 'زيت زيتون' => 'olive oil',
        'lemon juice' => 'lemon juice', 'عصير ليمون' => 'lemon juice',
        'tahini' => 'tahini', 'طحينة' => 'tahini',
        'salt' => 'salt', 'ملح' => 'salt',
        'water' => 'water', 'ماء' => 'water',
        'cumin' => 'cumin', 'كمون' => 'cumin',
        'plain whole-milk greek yogurt' => 'greek yogurt',
    ];

    public function __construct(private readonly RecipeNutrition $nutrition) {}

    public function estimate(array $items, int $servings): ?array
    {
        $catalog = Ingredient::whereIn('name', array_values(self::REFERENCES))->get()->keyBy('name');
        $lines = new Collection;
        foreach ($items as $item) {
            $reference = self::REFERENCES[mb_strtolower(trim($item['name']))] ?? null;
            $ingredient = $reference ? $catalog->get($reference) : null;
            $multiplier = match (mb_strtolower(trim($item['unit']))) {
                'g', 'gram', 'grams', 'غ', 'غرام' => 1,
                'kg', 'kilogram', 'kilograms', 'كغ', 'كجم' => 1000,
                default => null,
            };
            if (! $ingredient || ! $multiplier || ! is_numeric($item['quantity'])) return null;
            $grams = (float) $item['quantity'] * $multiplier;
            if (! is_finite($grams) || $grams <= 0 || $grams > 100000) return null;
            $line = new RecipeIngredient(['quantity_grams' => $grams]);
            $lines->push($line->setRelation('ingredient', $ingredient));
        }

        $recipe = (new Recipe(['servings' => $servings]))->setRelation('ingredients', $lines);
        $values = $this->nutrition->calculate($recipe)['per_serving'];
        return in_array(null, array_intersect_key($values, array_flip(['calories', 'protein', 'carbs', 'fat'])), true)
            ? null : $values;
    }
}
