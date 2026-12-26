<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\Category;
use App\Models\Recipe;
use App\Services\RecipeNutrition;
use Illuminate\Foundation\Testing\RefreshDatabase;
use InvalidArgumentException;
use Tests\TestCase;

class RecipeNutritionTest extends TestCase
{
    use RefreshDatabase;

    public function test_uses_edible_weight_and_scales_without_updating_the_recipe(): void
    {
        $recipe = $this->recipe();
        $ingredient = Ingredient::factory()->create([
            'name' => 'Test ingredient', 'name_ar' => 'مكون', 'default_unit' => 'g',
            'calories_per_100g' => 120, 'protein_per_100g' => 8,
            'carbohydrates_per_100g' => 12, 'fat_per_100g' => 5, 'fiber_per_100g' => null,
        ]);
        $row = $recipe->ingredients()->create(['ingredient_id' => $ingredient->id, 'quantity' => 0.5, 'unit' => 'kg']);

        $result = app(RecipeNutrition::class)->calculate($recipe, 1.5);
        $this->assertSame(500.0, $row->fresh()->quantity_grams);
        $this->assertSame(600.0, $result['batch']['calories']);
        $this->assertSame(150.0, $result['per_serving']['calories']);
        $this->assertSame(225.0, $result['portion']['calories']);
        $this->assertSame(15.0, $result['portion']['protein']);
        $this->assertNull($result['portion']['fiber']);
        $this->assertSame(4, (int) $recipe->fresh()->servings);
    }

    public function test_unknown_volume_conversion_is_not_counted_as_zero(): void
    {
        $recipe = $this->recipe();
        $ingredient = Ingredient::factory()->create([
            'name' => 'Test ingredient', 'name_ar' => 'مكون', 'default_unit' => 'g', 'calories_per_100g' => 120,
        ]);
        $row = $recipe->ingredients()->create(['ingredient_id' => $ingredient->id, 'quantity' => 1, 'unit' => 'cup']);

        $this->assertNull(app(RecipeNutrition::class)->calculate($recipe)['batch']['calories']);
        $row->update(['quantity_grams' => 180]);
        $this->assertSame(216.0, app(RecipeNutrition::class)->calculate($recipe->fresh())['batch']['calories']);
    }

    public function test_rejects_invalid_portions(): void
    {
        $this->expectException(InvalidArgumentException::class);
        app(RecipeNutrition::class)->calculate(new Recipe(['servings' => 4]), 0);
    }

    private function recipe(): Recipe
    {
        return Recipe::factory()->create([
            'category_id' => Category::factory()->create([
                'name' => 'Test cuisine', 'name_ar' => 'مطبخ', 'description' => 'Test', 'description_ar' => 'اختبار',
            ])->id,
            'title' => 'Nutrition test recipe', 'description' => 'Test description',
            'title_ar' => 'وصفة', 'description_ar' => 'اختبار', 'instructions_ar' => 'تعليمات',
            'instructions' => 'Test instructions', 'preparation_time' => 5,
            'cooking_time' => 10, 'servings' => 4,
        ]);
    }
}
