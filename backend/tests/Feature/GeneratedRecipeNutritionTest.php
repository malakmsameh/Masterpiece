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
