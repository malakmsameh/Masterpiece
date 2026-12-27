<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\Recipe;
use App\Services\GeneratedRecipeNutrition;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GeneratedRecipeNutritionTest extends TestCase
{
    use RefreshDatabase;

    public function test_arabic_salad_uses_reference_weights_and_liquid_conversions_without_catalog_rows(): void
    {
        $service = app(GeneratedRecipeNutrition::class);
        $items = [
            ['name' => 'حمص مسلوق ومصفّى', 'unit' => 'غ', 'quantity' => '٢٠٠'],
            ['name' => 'بندورة', 'unit' => 'غ', 'quantity' => '150'],
            ['name' => 'خيار', 'unit' => 'غ', 'quantity' => '200'],
            ['name' => 'عصير ليمون', 'unit' => 'مل', 'quantity' => '30'],
            ['name' => 'زيت زيتون', 'unit' => 'مل', 'quantity' => '30'],
            ['name' => 'بقدونس', 'unit' => 'غ', 'quantity' => '15'],
        ];
        $estimate = $service->estimate($items, 2);
        $this->assertEqualsWithDelta(317.9, $estimate['calories'], 0.01);
        $this->assertGreaterThan(0, $estimate['fiber']);
        $this->assertDatabaseCount('ingredients', 0);

        $items[2]['unit'] = 'مل';
        $this->assertNull($service->estimate($items, 2));
    }

    public function test_measured_match_uses_catalog_values_without_persisting_a_recipe(): void
    {
        Ingredient::create([
            'name' => 'chickpeas', 'name_ar' => 'حمص', 'default_unit' => 'g',
            'calories_per_100g' => 164, 'protein_per_100g' => 8.86,
            'carbohydrates_per_100g' => 27.42, 'fat_per_100g' => 2.59,
        ]);
        $service = app(GeneratedRecipeNutrition::class);
        $this->assertSame(164.0, $service->estimate([
            ['name' => 'cooked chickpeas', 'unit' => 'kg', 'quantity' => '0.2'],
        ], 2)['calories']);
        $this->assertDatabaseCount((new Recipe)->getTable(), 0);
        $this->assertNull($service->estimate([
            ['name' => 'chickpeas', 'unit' => 'g', 'quantity' => '200'],
        ], 2));
        $this->assertNull($service->estimate([
            ['name' => 'cooked chickpeas', 'unit' => 'cup', 'quantity' => '1'],
        ], 2));
    }
}
