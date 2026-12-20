<?php

namespace Tests\Feature;

use App\Models\Recipe;
use App\Models\RecipeTranslation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseSeederSafetyTest extends TestCase
{
    use RefreshDatabase;

    public function test_local_seeders_are_repeatable_and_preserve_existing_edits(): void
    {
        $this->seed();

        $recipe = Recipe::query()->where('title', 'Baba Ganoush')->firstOrFail();
        $recipe->description = 'Developer edited description.';
        $recipe->save();

        $user = User::query()->where('email', 'amina@gmail.com')->firstOrFail();
        $user->profile()->update(['daily_water_target' => 2345]);

        $before = [
            'recipes' => Recipe::count(),
            'translations' => RecipeTranslation::count(),
            'users' => User::count(),
            'admins' => \App\Models\Admin::count(),
        ];

        $this->seed();

        $this->assertSame($before['recipes'], Recipe::count());
        $this->assertSame($before['translations'], RecipeTranslation::count());
        $this->assertSame($before['users'], User::count());
        $this->assertSame($before['admins'], \App\Models\Admin::count());
        $this->assertSame('Developer edited description.', $recipe->fresh()->description);
        $this->assertSame(2345, $user->profile()->value('daily_water_target'));
        $this->assertSame(0, Recipe::query()->where('status', 'published')->count());
        $this->assertSame(0, RecipeTranslation::query()->where('status', 'approved')->count());
        $this->assertSame(0, \App\Models\Subscription::count());
    }

    public function test_imported_ingredient_lines_keep_canonical_names_units_and_source_notes(): void
    {
        $this->seed();

        $harissa = DB::table('recipe_ingredients')
            ->join('recipes', 'recipes.id', '=', 'recipe_ingredients.recipe_id')
            ->join('ingredients', 'ingredients.id', '=', 'recipe_ingredients.ingredient_id')
            ->where('recipes.title', 'Spiced Moroccan Vegetable Soup with Chickpeas, Cilantro, and Lemon (Harira)')
            ->where('ingredients.name', 'harissa')
            ->first(['recipe_ingredients.quantity', 'recipe_ingredients.unit', 'recipe_ingredients.notes']);
        $this->assertNotNull($harissa);
        $this->assertSame('0.5', (string) $harissa->quantity);
        $this->assertSame('teaspoon', $harissa->unit);
        $this->assertStringContainsString('1/2 to 1 teaspoon harissa', $harissa->notes);

        $cucumber = DB::table('recipe_ingredients')
            ->join('recipes', 'recipes.id', '=', 'recipe_ingredients.recipe_id')
            ->join('ingredients', 'ingredients.id', '=', 'recipe_ingredients.ingredient_id')
            ->where('recipes.title', "Man'oushe with Za'atar Oil, Tomatoes, and Cucumber")
            ->where('ingredients.name', 'cucumber')
            ->first(['recipe_ingredients.quantity', 'recipe_ingredients.unit', 'recipe_ingredients.notes']);
        $this->assertNotNull($cucumber);
        $this->assertSame('piece', $cucumber->unit);
        $this->assertStringContainsString('English hothouse cucumber', $cucumber->notes);

        $rice = DB::table('recipe_ingredients')
            ->join('recipes', 'recipes.id', '=', 'recipe_ingredients.recipe_id')
            ->join('ingredients', 'ingredients.id', '=', 'recipe_ingredients.ingredient_id')
            ->where('recipes.title', 'Lebanese Style Stuffed Eggplant')
            ->where('ingredients.name', 'rice')
            ->first(['recipe_ingredients.quantity', 'recipe_ingredients.unit']);
        $this->assertNotNull($rice);
        $this->assertSame('cup', $rice->unit);
    }
}
