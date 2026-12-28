<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Category;
use App\Models\DietaryPreference;
use App\Models\Ingredient;
use App\Models\MealType;
use App\Models\Recipe;
use App\Services\RecipeNutrition;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

final class NutritionReferenceRecipeSeeder extends Seeder
{
    public function run(RecipeNutrition $nutrition): void
    {
        $connection = DB::connection();
        if (! app()->environment('local') || $connection->getDriverName() !== 'mysql'
            || $connection->getConfig('host') !== '127.0.0.1'
            || $connection->selectOne('SELECT DATABASE() AS name')->name !== 'tabkha_demo_2') {
            throw new RuntimeException('Seed reference recipes only into the isolated local tabkha_demo_2 database.');
        }

        DB::transaction(function () use ($nutrition): void {
            $dataset = json_decode(file_get_contents(database_path('seeders/data/ingredient_nutrition_usda.json')), true, flags: JSON_THROW_ON_ERROR);
            $ingredients = Ingredient::all()->keyBy(fn (Ingredient $item) => mb_strtolower($item->name));
            foreach ($dataset['records'] as $record) {
                $names = $record['name'] === 'eggs' ? ['egg', 'eggs'] : [$record['name']];
                foreach ($names as $name) {
                    $ingredient = $ingredients->get($name);
                    if (! $ingredient || $ingredient->nutrition_reference) continue;
                    foreach ($record['nutrition'] as $field => $value) {
                        if ($value === null ? $ingredient->{$field} !== null
                            : $ingredient->{$field} === null || abs($ingredient->{$field} - $value) > 0.001) {
                            continue 2;
                        }
                    }
                    $ingredient->update(['nutrition_reference' => [
                        'source' => $record['fdc_id'] ? $dataset['source'] : $record['food_description'],
                        'source_url' => $record['source_url'] ?? 'https://fdc.nal.usda.gov/food-details/'.$record['fdc_id'].'/nutrients',
                        'fdc_id' => $record['fdc_id'], 'reference_grams' => 100,
                        'food_description' => $record['food_description'], 'match_note' => $record['match_note'],
                    ]]);
                }
            }

            $category = Category::where('name', 'Levantine')->firstOrFail();
            $admin = Admin::where('email', 'admin@tabkha.test')->firstOrFail();
            $meal = MealType::where('slug', 'lunch')->firstOrFail();
            foreach (require database_path('seeders/data/nutrition-qa-recipes.php') as $record) {
                [$title, $titleAr, $description, $descriptionAr, $prep, $cook, $amounts, $instructions, $instructionsAr, $diet] = $record;
                $recipe = Recipe::firstOrCreate(['admin_id' => $admin->id, 'title' => $title], [
                    'category_id' => $category->id, 'title_ar' => $titleAr, 'description' => $description,
                    'description_ar' => $descriptionAr, 'instructions' => $instructions, 'instructions_ar' => $instructionsAr,
                    'preparation_time' => $prep, 'cooking_time' => $cook, 'servings' => 2, 'difficulty' => 'easy',
                    'status' => 'draft', 'nutrition_status' => 'estimated',
                    'nutrition_note' => 'Estimated from weighed edible ingredients and catalog nutrition references.',
                ]);
                if (! $recipe->wasRecentlyCreated) continue;
                foreach ($amounts as $name => $grams) {
                    $ingredient = $ingredients->get($name);
                    if (! $ingredient?->nutrition_reference) throw new RuntimeException("Missing nutrition reference for $name.");
                    $recipe->ingredients()->create(['ingredient_id' => $ingredient->id, 'quantity' => $grams, 'unit' => 'g']);
                }
                $perServing = $nutrition->calculate($recipe)['per_serving'];
                foreach (['calories', 'protein', 'carbs', 'fat', 'fiber'] as $key) {
                    $recipe->{$key.'_per_serving'} = $perServing[$key];
                }
                $recipe->save();
                $recipe->mealTypes()->attach($meal);
                $recipe->dietaryPreferences()->attach(DietaryPreference::where('slug', $diet)->firstOrFail());
                foreach (['en' => [$title, $description, $instructions], 'ar' => [$titleAr, $descriptionAr, $instructionsAr]] as $locale => [$name, $summary, $method]) {
                    $translation = $recipe->translations()->create([
                        'locale' => $locale, 'title' => $name, 'description' => $summary, 'instructions' => $method,
                        'content_source' => 'manual', 'status' => 'draft', 'created_by_admin_id' => $admin->id,
                    ]);
                    foreach ($recipe->ingredients as $item) {
                        $translation->ingredientUnits()->create(['recipe_ingredient_id' => $item->id, 'unit_label' => $locale === 'ar' ? 'غ' : 'g']);
                    }
                }
            }
        });
    }
}
