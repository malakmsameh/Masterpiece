<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Admin;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Models\RecipeTranslation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecipeTranslationApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_recipe_api_returns_only_approved_content_for_the_requested_locale(): void
    {
        $category = Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $recipe = Recipe::create([
            'category_id' => $category->id, 'title' => 'Oat breakfast', 'title_ar' => 'فطور الشوفان',
            'description' => 'English detail', 'description_ar' => 'وصف عربي', 'instructions' => 'Cook oats',
            'instructions_ar' => 'اطبخ الشوفان', 'preparation_time' => 5, 'cooking_time' => 5, 'servings' => 1,
            'status' => 'published', 'source_type' => 'admin',
        ]);
        RecipeTranslation::create([
            'recipe_id' => $recipe->id, 'locale' => 'en', 'title' => 'Oat breakfast',
            'description' => 'Approved English', 'instructions' => 'Cook in English', 'status' => 'approved',
            'content_source' => 'manual', 'source_locale' => 'en',
        ]);
        RecipeTranslation::create([
            'recipe_id' => $recipe->id, 'locale' => 'ar', 'title' => 'فطور الشوفان',
            'description' => 'Arabic awaiting review', 'instructions' => 'خطوات عربية', 'status' => 'needs_review',
            'content_source' => null, 'source_locale' => null,
        ]);

        $this->getJson('/api/recipes?locale=en')->assertOk()
            ->assertJsonPath('data.0.title', 'Oat breakfast')
            ->assertJsonPath('data.0.description', 'Approved English')
            ->assertJsonMissingPath('data.0.title_ar')
            ->assertJsonMissingPath('data.0.description_ar');
        $this->getJson('/api/recipes?locale=ar')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/recipes/'.$recipe->id.'?locale=ar')->assertNotFound();
    }

    public function test_draft_recipe_never_appears_in_public_lists_even_with_approved_translation(): void
    {
        $category = Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $recipe = Recipe::create([
            'category_id' => $category->id, 'title' => 'Private', 'title_ar' => 'خاص',
            'description' => '', 'description_ar' => '', 'instructions' => '', 'instructions_ar' => '',
            'preparation_time' => 5, 'cooking_time' => 5, 'servings' => 1, 'status' => 'draft',
        ]);
        RecipeTranslation::create(['recipe_id' => $recipe->id, 'locale' => 'en', 'title' => 'Private', 'status' => 'approved']);

        $this->getJson('/api/recipes?locale=en')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/recipes/'.$recipe->id.'?locale=en')->assertNotFound();
    }

    public function test_admin_translation_endpoints_require_admin_authentication(): void
    {
        $this->getJson('/api/admin/recipes/1/translations')->assertUnauthorized();
    }

    public function test_admin_recipe_list_searches_translation_titles_and_filters_translation_review_state(): void
    {
        $category = Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $recipe = Recipe::create([
            'category_id' => $category->id, 'title' => 'Legacy title', 'title_ar' => 'عنوان قديم',
            'description' => '', 'description_ar' => '', 'instructions' => '', 'instructions_ar' => '',
            'preparation_time' => 0, 'cooking_time' => 0, 'servings' => 1, 'status' => 'draft',
        ]);
        RecipeTranslation::create([
            'recipe_id' => $recipe->id, 'locale' => 'en', 'title' => 'Translation-only title',
            'status' => 'needs_review', 'content_source' => 'manual', 'source_locale' => 'en',
        ]);
        RecipeTranslation::create([
            'recipe_id' => $recipe->id, 'locale' => 'ar', 'title' => 'عنوان للمراجعة',
            'status' => 'pending_review', 'content_source' => 'manual', 'source_locale' => 'ar',
        ]);
        $admin = Admin::create(['name' => 'Recipe reviewer', 'email' => 'recipe-reviewer@example.test', 'password' => 'password', 'is_active' => true]);
        $this->actingAs($admin, 'sanctum');

        $this->getJson('/api/admin/recipes?search=Translation-only%20title')->assertOk()
            ->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $recipe->id);
        $this->getJson('/api/admin/recipes?translation_locale=ar&translation_status=pending_review')->assertOk()
            ->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $recipe->id);
        $this->getJson('/api/admin/recipes?translation_locale=en&translation_status=approved')->assertOk()
            ->assertJsonPath('total', 0);
    }

    public function test_admin_can_review_translation_and_existing_ingredient_line_ids_are_preserved(): void
    {
        $category = Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $ingredient = Ingredient::create(['name' => 'oats', 'name_ar' => 'شوفان', 'default_unit' => 'g']);
        $recipe = Recipe::create([
            'category_id' => $category->id, 'title' => 'Oat meal', 'title_ar' => 'وجبة شوفان',
            'description' => 'Original description', 'description_ar' => 'وصف قديم',
            'instructions' => 'Cook oats', 'instructions_ar' => 'اطبخ الشوفان',
            'preparation_time' => 5, 'cooking_time' => 5, 'servings' => 1, 'status' => 'published',
        ]);
        $line = RecipeIngredient::create(['recipe_id' => $recipe->id, 'ingredient_id' => $ingredient->id, 'quantity' => 50, 'unit' => 'g']);
        $translation = RecipeTranslation::create([
            'recipe_id' => $recipe->id, 'locale' => 'en', 'title' => 'Oat meal',
            'description' => 'Original description', 'instructions' => 'Cook oats', 'status' => 'needs_review',
        ]);
        $admin = Admin::create(['name' => 'Reviewer', 'email' => 'reviewer@example.test', 'password' => 'password', 'is_active' => true]);
        $this->actingAs($admin, 'sanctum');

        $this->putJson("/api/admin/recipes/{$recipe->id}/translations/en", [
            'title' => 'Oat meal', 'description' => 'Original description', 'instructions' => 'Cook oats',
            'nutrition_note' => '', 'content_source' => 'manual', 'source_locale' => 'en',
            'ingredient_units' => [['recipe_ingredient_id' => $line->id, 'unit_label' => 'g', 'notes' => '']],
        ])->assertStatus(409);
        $this->putJson("/api/admin/recipes/{$recipe->id}/translations/en", [
            'title' => 'Oat meal', 'description' => 'Original description', 'instructions' => 'Cook oats',
            'nutrition_note' => '', 'content_source' => 'manual', 'source_locale' => 'en',
            'confirm_overwrite' => true,
            'ingredient_units' => [['recipe_ingredient_id' => $line->id, 'unit_label' => 'g', 'notes' => '']],
        ])->assertOk()->assertJsonPath('translation.status', 'needs_review');

        $this->postJson("/api/admin/recipes/{$recipe->id}/translations/en/submit", [])->assertOk()->assertJsonPath('translation.status', 'pending_review');
        $this->postJson("/api/admin/recipes/{$recipe->id}/translations/en/approve", [])->assertOk()->assertJsonPath('translation.status', 'approved');
        $this->assertDatabaseHas('recipe_ingredients', ['id' => $line->id, 'quantity' => 50, 'unit' => 'g']);
        $this->assertDatabaseHas('recipe_ingredient_translations', ['recipe_translation_id' => $translation->id, 'recipe_ingredient_id' => $line->id, 'unit_label' => 'g']);

        $this->getJson("/api/recipes/{$recipe->id}?locale=en")->assertOk()->assertJsonPath('recipe.title', 'Oat meal');
        $this->getJson("/api/recipes/{$recipe->id}?locale=ar")->assertNotFound();
    }
}
