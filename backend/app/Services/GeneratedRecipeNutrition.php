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
        'cooked chickpeas' => 'chickpeas', 'cooked and drained chickpeas' => 'chickpeas',
        'حمص مسلوق' => 'chickpeas', 'حمص مسلوق ومصفى' => 'chickpeas', 'حمص مطبوخ' => 'chickpeas',
        'raw tomato' => 'tomato', 'tomato' => 'tomato', 'tomatoes' => 'tomato',
        'طماطم' => 'tomato', 'بندورة' => 'tomato',
        'raw cucumber' => 'cucumber', 'cucumber' => 'cucumber', 'خيار' => 'cucumber',
        'parsley' => 'parsley', 'fresh parsley' => 'parsley', 'بقدونس' => 'parsley',
        'olive oil' => 'olive oil', 'زيت زيتون' => 'olive oil',
        'lemon juice' => 'lemon juice', 'عصير ليمون' => 'lemon juice',
        'tahini' => 'tahini', 'طحينة' => 'tahini',
        'salt' => 'salt', 'ملح' => 'salt',
        'water' => 'water', 'ماء' => 'water',
        'cumin' => 'cumin', 'كمون' => 'cumin',
        'plain whole-milk greek yogurt' => 'greek yogurt',
    ];

    // Approximate gram weights per millilitre, based on USDA household measures.
    private const LIQUID_DENSITY = ['olive oil' => 13.5 / 15, 'lemon juice' => 244 / 240, 'water' => 1];

    public function __construct(private readonly RecipeNutrition $nutrition) {}

    public function estimate(array $items, int $servings): ?array
    {
        $referenceData = collect(json_decode(file_get_contents(database_path('seeders/data/ingredient_nutrition_usda.json')), true)['records'])->keyBy('name');
        $catalog = Ingredient::whereIn('name', array_values(self::REFERENCES))->get()->keyBy('name');
        $lines = new Collection;
        foreach ($items as $item) {
            $name = preg_replace('/\p{Mn}/u', '', mb_strtolower(trim($item['name'])));
            $reference = self::REFERENCES[$name] ?? null;
            if (! $reference) return null;
            $ingredient = $catalog->get($reference);
            $fallback = $referenceData->get($reference)['nutrition'] ?? [];
            if (! $ingredient || in_array(null, [$ingredient->calories_per_100g, $ingredient->protein_per_100g, $ingredient->carbohydrates_per_100g, $ingredient->fat_per_100g], true)) {
                $ingredient = new Ingredient($fallback);
            }
            $multiplier = match (mb_strtolower(trim($item['unit']))) {
                'g', 'gram', 'grams', 'غ', 'غرام' => 1,
                'kg', 'kilogram', 'kilograms', 'كغ', 'كجم' => 1000,
                'ml', 'milliliter', 'milliliters', 'مل', 'ملليلتر' => self::LIQUID_DENSITY[$reference] ?? null,
                default => null,
            };
            $quantity = strtr(trim($item['quantity']), ['٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9','٫'=>'.']);
            if (! $multiplier || ! is_numeric($quantity)) return null;
            $grams = (float) $quantity * $multiplier;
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
