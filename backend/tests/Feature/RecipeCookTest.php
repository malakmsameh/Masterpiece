<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Recipe;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class RecipeCookTest extends TestCase
{
    use RefreshDatabase;

    private function recipe(string $status = 'published'): Recipe
    {
        return Recipe::factory()->create([
            'category_id' => Category::factory()->create(['name'=>'Test cuisine','name_ar'=>'مطبخ تجريبي','description'=>'Test','description_ar'=>'وصف'])->id,
            'status'=>$status, 'servings'=>4, 'title'=>'Original title', 'title_ar'=>'عنوان',
            'description'=>'Test description', 'description_ar'=>'وصف', 'instructions'=>'Test step', 'instructions_ar'=>'خطوة',
            'preparation_time'=>5, 'cooking_time'=>10,
        ]);
    }

    public function test_public_serving_scaling_does_not_change_steps_or_persist(): void
    {
        $recipe = $this->recipe();
        $translation = $recipe->translations()->create([
            'locale'=>'en', 'status'=>'approved', 'title'=>'Tomato skillet',
            'instructions'=>"Dice the tomatoes.\nCook at 190 °C for 10 minutes.",
        ]);
        $tomato = Ingredient::factory()->create(['name'=>'Tomato','name_ar'=>'بندورة','default_unit'=>'g','calories_per_100g'=>18,'protein_per_100g'=>1,'carbohydrates_per_100g'=>4,'fat_per_100g'=>0,'fiber_per_100g'=>1]);
        $line = $recipe->ingredients()->create(['ingredient_id'=>$tomato->id,'quantity'=>200,'unit'=>'g']);
        $translation->ingredientUnits()->create(['recipe_ingredient_id'=>$line->id,'unit_label'=>'g']);
        $base = $this->getJson("/api/recipes/{$recipe->id}/cook?locale=en")->assertOk()
            ->assertJsonPath('steps.1','Cook at 190 °C for 10 minutes.')
            ->assertJsonPath('ingredients.0.quantity',200)->json();
        $this->getJson("/api/recipes/{$recipe->id}/cook?locale=en&portions=2.25")->assertOk()
            ->assertJsonPath('servings',2.25)->assertJsonPath('ingredients.0.quantity',112.5)
            ->assertJsonPath('steps',$base['steps'])->assertJsonPath('revision',$base['revision']);
        $this->assertEquals(200,$line->fresh()->quantity);
        $this->assertSame(4,$recipe->fresh()->servings);
    }

    public function test_malformed_portions_and_nonpublic_content_are_blocked(): void
    {
        $recipe = $this->recipe();
        $recipe->translations()->create(['locale'=>'ar','status'=>'approved','title'=>'وصفة','instructions'=>'قطّعي البندورة. أضيفي الملح.']);
        $recipe->translations()->create(['locale'=>'en','status'=>'draft','title'=>'Not approved','instructions'=>'Not visible']);
        $url="/api/recipes/{$recipe->id}/cook";
        $this->getJson($url.'?locale=ar')->assertOk()->assertJsonCount(2,'steps');
        foreach (['0','-1','100.25','2.3','invalid'] as $bad) {
            $this->getJson($url.'?locale=ar&portions='.$bad)->assertUnprocessable();
        }
        $this->getJson($url.'?locale=en')->assertNotFound();
        $this->getJson($url.'?locale=fr')->assertUnprocessable();
        $recipe->update(['status'=>'draft']);
        $this->getJson($url.'?locale=ar')->assertNotFound();
    }
}
