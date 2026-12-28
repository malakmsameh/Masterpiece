<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Admin;
use App\Models\Tag;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Models\RecipeTranslation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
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

    public function test_placeholder_source_is_rejected_before_any_provider_request(): void
    {
        Http::fake();
        $category = Category::create(['name' => 'Demo', 'name_ar' => 'تجربة', 'description' => '', 'description_ar' => '']);
        $recipe = Recipe::create([
            'category_id' => $category->id, 'title' => '', 'title_ar' => 'سسسس',
            'description' => '', 'description_ar' => '', 'instructions' => '', 'instructions_ar' => 'سسسس',
            'preparation_time' => 5, 'cooking_time' => 5, 'servings' => 1, 'status' => 'draft',
        ]);
        RecipeTranslation::create([
            'recipe_id' => $recipe->id, 'locale' => 'ar', 'title' => 'سسسس', 'instructions' => 'س س س',
            'status' => 'draft', 'content_source' => 'manual', 'source_locale' => 'ar',
        ]);
        $this->actingAs(Admin::factory()->create(['is_active' => true]), 'sanctum')
            ->postJson("/api/admin/recipes/{$recipe->id}/translations/en/generate", ['source_locale' => 'ar'])
            ->assertUnprocessable()->assertJsonPath('failure_code', 'source_content_incomplete');
        Http::assertNothingSent();
    }

    public function test_old_automatic_translation_requests_are_rejected_before_calling_provider(): void
    {
        Http::fake();
        $category = Category::create(['name'=>'Main','name_ar'=>'رئيسية','description'=>'','description_ar'=>'']);
        $recipe = Recipe::create([
            'category_id'=>$category->id,'title'=>'','title_ar'=>'سلطة بندورة',
            'description'=>'','description_ar'=>'سلطة بسيطة','instructions'=>'','instructions_ar'=>'اغسلي البندورة وقطّعيها.',
            'preparation_time'=>4,'cooking_time'=>0,'servings'=>2,'status'=>'draft',
        ]);
        $recipe->translations()->create([
            'locale'=>'ar','title'=>'سلطة بندورة','description'=>'سلطة بسيطة','instructions'=>'اغسلي البندورة وقطّعيها.',
            'status'=>'draft','content_source'=>'original','source_locale'=>'ar',
        ]);
        $this->actingAs(Admin::factory()->create(['is_active'=>true]),'sanctum')
            ->postJson("/api/admin/recipes/{$recipe->id}/translations/en/generate",['source_locale'=>'ar','save_empty_draft'=>true])
            ->assertUnprocessable()->assertJsonValidationErrors('save_empty_draft');
        Http::assertNothingSent();
        $this->assertDatabaseMissing('recipe_translations',['recipe_id'=>$recipe->id,'locale'=>'en']);
    }

    public function test_admin_can_hide_import_marker_without_deleting_it(): void
    {
        Tag::create(['name' => 'Imported', 'name_ar' => 'مستورد', 'slug' => 'dataset-import']);
        Tag::create(['name' => 'Home', 'name_ar' => 'منزلي', 'slug' => 'comfort-food']);
        $this->actingAs(Admin::factory()->create(['is_active' => true]), 'sanctum')
            ->getJson('/api/admin/tags?hide_import_marker=1')->assertOk()->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.slug', 'comfort-food');
        $this->getJson('/api/admin/tags')->assertOk()->assertJsonPath('total', 2);
        $this->assertDatabaseHas('tags', ['slug' => 'dataset-import']);
    }

    public function test_translation_generation_uses_groq_strict_schema_and_returns_an_unsaved_review_proposal(): void
    {
        config(['services.groq.api_key' => 'test-secret', 'services.groq.model' => 'openai/gpt-oss-120b', 'services.groq.base_url' => 'https://api.groq.com/openai/v1']);
        $category = Category::create(['name' => 'Main', 'name_ar' => 'طبق رئيسي', 'description' => '', 'description_ar' => '']);
        $ingredient = Ingredient::create(['name' => 'rice', 'name_ar' => 'أرز', 'default_unit' => 'cup']);
        $recipe = Recipe::create([
            'category_id' => $category->id, 'title' => 'Rice dish', 'title_ar' => 'طبق أرز',
            'description' => 'A rice dish', 'description_ar' => 'طبق من الأرز', 'instructions' => 'Cook the rice.', 'instructions_ar' => 'اطبخ الأرز.',
            'preparation_time' => 10, 'cooking_time' => 20, 'servings' => 2, 'status' => 'draft',
        ]);
        $line = RecipeIngredient::create(['recipe_id' => $recipe->id, 'ingredient_id' => $ingredient->id, 'quantity' => 2, 'unit' => 'cup']);
        RecipeTranslation::create([
            'recipe_id' => $recipe->id, 'locale' => 'en', 'title' => 'Rice dish', 'description' => 'A rice dish',
            'instructions' => 'Cook the rice.', 'status' => 'needs_review', 'content_source' => 'original', 'source_locale' => 'en',
        ]);
        $translationContent = json_encode([
            'title' => 'طبق أرز', 'description' => 'طبق من الأرز', 'instructions' => 'اطبخ الأرز.', 'nutrition_note' => '',
            'ingredient_units' => [['recipe_ingredient_id' => $line->id, 'unit_label' => 'كوب', 'notes' => '']],
        ], JSON_UNESCAPED_UNICODE);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => $translationContent]]]], 200)]);
        $admin = Admin::create(['name' => 'Translator', 'email' => 'schema-translator@example.test', 'password' => 'password', 'is_active' => true]);
        $this->actingAs($admin, 'sanctum');

        $this->postJson("/api/admin/recipes/{$recipe->id}/translations/ar/generate?locale=ar", ['source_locale' => 'en'])
            ->assertOk()->assertJsonPath('saved', false)->assertJsonPath('proposal.ingredient_units.0.recipe_ingredient_id', $line->id);
        $this->assertDatabaseMissing('recipe_translations', ['recipe_id' => $recipe->id, 'locale' => 'ar']);
        Http::assertSent(fn ($request) => $request['response_format']['type'] === 'json_schema'
            && $request['response_format']['json_schema']['strict'] === true
            && $request['response_format']['json_schema']['schema']['properties']['ingredient_units']['items']['properties']['recipe_ingredient_id']['type'] === 'integer');
    }

    public function test_admin_taxonomy_api_returns_only_the_selected_name_and_updates_one_locale(): void
    {
        $admin = Admin::create(['name'=>'Taxonomy admin','email'=>'taxonomy-admin@example.test','password'=>'password','is_active'=>true]);
        $tag = Tag::create(['name'=>'Breakfast','name_ar'=>'فطور','slug'=>'breakfast','is_active'=>true]);
        $this->actingAs($admin,'sanctum');

        $this->getJson('/api/admin/tags?locale=ar')->assertOk()->assertJsonPath('data.0.name','فطور')
            ->assertJsonPath('data.0.locale','ar')->assertJsonMissingPath('data.0.name_ar');
        $this->putJson('/api/admin/tags/'.$tag->id, ['locale'=>'ar','name'=>'فطور صباحي','slug'=>'breakfast','is_active'=>true])->assertOk()
            ->assertJsonPath('tag.name','فطور صباحي')->assertJsonMissingPath('tag.name_ar');
        $this->assertDatabaseHas('tags',['id'=>$tag->id,'name'=>'Breakfast','name_ar'=>'فطور صباحي']);
        $this->getJson('/api/admin/tags?locale=en')->assertOk()->assertJsonPath('data.0.name','Breakfast')->assertJsonMissingPath('data.0.name_ar');
    }

    public function test_admin_translation_content_and_nested_ingredient_labels_are_isolated_by_locale(): void
    {
        $category = Category::create(['name'=>'Breakfast','name_ar'=>'فطور','description'=>'Meal','description_ar'=>'وجبة']);
        $ingredient = Ingredient::create(['name'=>'oats','name_ar'=>'شوفان','default_unit'=>'g']);
        $recipe = Recipe::create(['category_id'=>$category->id,'title'=>'Oats','title_ar'=>'شوفان','description'=>'','description_ar'=>'','instructions'=>'','instructions_ar'=>'','preparation_time'=>1,'cooking_time'=>1,'servings'=>1,'status'=>'draft']);
        $line = RecipeIngredient::create(['recipe_id'=>$recipe->id,'ingredient_id'=>$ingredient->id,'quantity'=>1,'unit'=>'g','notes'=>'to taste','notes_ar'=>'حسب الرغبة']);
        foreach (['en'=>['Oats','Oats description'],'ar'=>['الشوفان','وصف الشوفان']] as $locale=>$text) {
            $recipe->translations()->create(['locale'=>$locale,'title'=>$text[0],'description'=>$text[1],'instructions'=>$text[1],'status'=>'draft','content_source'=>'manual','source_locale'=>$locale]);
        }
        $admin = Admin::create(['name'=>'Locale reviewer','email'=>'locale-reviewer@example.test','password'=>'password','is_active'=>true]);
        $this->actingAs($admin,'sanctum')->getJson('/api/admin/recipes/'.$recipe->id.'/translations?locale=ar')->assertOk()
            ->assertJsonPath('translations.0.locale','ar')->assertJsonMissing(['title'=>'Oats'])
            ->assertJsonPath('ingredient_lines.0.name','شوفان')->assertJsonMissingPath('ingredient_lines.0.name_ar')
            ->assertJsonPath('ingredient_lines.0.notes','حسب الرغبة')->assertJsonMissingPath('ingredient_lines.0.notes_ar');
    }

    public function test_admin_recipe_editor_writes_only_the_selected_content_locale(): void
    {
        $admin = Admin::create(['name'=>'Recipe editor','email'=>'recipe-editor@example.test','password'=>'password','is_active'=>true]);
        $category = Category::create(['name'=>'Breakfast','name_ar'=>'فطور','description'=>'','description_ar'=>'']);
        $ingredient = Ingredient::create(['name'=>'oats','name_ar'=>'شوفان','default_unit'=>'g']);
        $this->actingAs($admin,'sanctum');
        $response = $this->postJson('/api/admin/recipes', [
            'locale'=>'ar','category_id'=>$category->id,'title'=>'وصفة شوفان','description'=>'وصف بالعربية','instructions'=>'اطبخ الشوفان',
            'preparation_time'=>5,'cooking_time'=>5,'servings'=>1,'ingredients'=>[['ingredient_id'=>$ingredient->id,'quantity'=>50,'unit'=>'g']],
        ])->assertCreated()->assertJsonPath('recipe.title','وصفة شوفان')->assertJsonMissingPath('recipe.title_ar');
        $id = $response->json('recipe.id');
        $this->assertDatabaseHas('recipes',['id'=>$id,'title'=>'','title_ar'=>'وصفة شوفان','description'=>'','description_ar'=>'وصف بالعربية']);
        $this->patchJson('/api/admin/recipes/'.$id, ['locale'=>'en','title'=>'Oat recipe'])->assertOk()
            ->assertJsonPath('recipe.title','Oat recipe')->assertJsonMissingPath('recipe.title_ar');
        $this->assertDatabaseHas('recipes',['id'=>$id,'title'=>'Oat recipe','title_ar'=>'وصفة شوفان']);
    }

    public function test_admin_reference_lookups_and_search_use_only_the_selected_locale(): void
    {
        $admin = Admin::create(['name'=>'Reference admin','email'=>'reference-admin@example.test','password'=>'password','is_active'=>true]);
        Category::create(['name'=>'Breakfast','name_ar'=>'فطور','description'=>'Morning meal','description_ar'=>'وجبة صباحية']);
        Ingredient::create(['name'=>'oats','name_ar'=>'شوفان','default_unit'=>'g']);
        $this->actingAs($admin,'sanctum')->getJson('/api/admin/lookups?locale=ar')->assertOk()
            ->assertJsonPath('categories.0.name','فطور')->assertJsonMissingPath('categories.0.name_ar')
            ->assertJsonPath('ingredients.0.name','شوفان')->assertJsonMissingPath('ingredients.0.name_ar');
        $this->getJson('/api/admin/categories?locale=ar&search=Breakfast')->assertOk()->assertJsonCount(0,'data');
        $this->getJson('/api/admin/categories?locale=ar&search=فطور')->assertOk()->assertJsonCount(1,'data')->assertJsonPath('data.0.name','فطور');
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

        $this->getJson('/api/admin/recipes?locale=en&search=Translation-only%20title')->assertOk()
            ->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $recipe->id);
        $this->getJson('/api/admin/recipes?locale=en&search=عنوان%20للمراجعة')->assertOk()->assertJsonPath('total', 0);
        $this->getJson('/api/admin/recipes?locale=en&search=عنوان%20للمراجعة&search_all_locales=1')->assertOk()
            ->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $recipe->id)
            ->assertJsonPath('data.0.title', 'Legacy title')->assertJsonMissingPath('data.0.title_ar');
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

    public function test_admin_cannot_publish_until_both_translations_are_approved(): void
    {
        $admin = Admin::create(['name' => 'Reviewer', 'email' => 'publisher@example.test', 'password' => 'password', 'is_active' => true]);
        $category = Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $ingredient = Ingredient::create(['name' => 'Oats', 'name_ar' => 'شوفان', 'default_unit' => 'g']);
        $recipe = Recipe::create([
            'category_id' => $category->id, 'title' => 'Oat meal', 'title_ar' => 'وجبة شوفان',
            'description' => 'Cooked oats', 'description_ar' => 'شوفان مطبوخ',
            'instructions' => 'Simmer oats', 'instructions_ar' => 'اطبخ الشوفان',
            'preparation_time' => 5, 'cooking_time' => 5, 'servings' => 2, 'status' => 'draft',
        ]);
        $recipe->ingredients()->create(['ingredient_id' => $ingredient->id, 'quantity' => 1, 'unit' => 'cup', 'quantity_grams' => 120]);
        $recipe->translations()->create(['locale' => 'en', 'title' => 'Oat meal', 'status' => 'approved']);
        $arabic = $recipe->translations()->create(['locale' => 'ar', 'title' => 'وجبة شوفان', 'status' => 'pending_review']);
        $this->actingAs($admin, 'sanctum');
        $endpoint = "/api/admin/recipes/{$recipe->id}";
        $public = "/api/recipes/{$recipe->id}";

        $this->patchJson($endpoint, ['locale' => 'en', 'status' => 'published'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->assertSame('draft', $recipe->fresh()->status);
        $this->getJson($public.'?locale=en')->assertNotFound();

        $arabic->update(['status' => 'approved']);
        $this->patchJson($endpoint, ['locale' => 'en', 'status' => 'published'])->assertOk();
        $this->getJson($public.'?locale=en')->assertOk()->assertJsonPath('recipe.title', 'Oat meal');
        $this->getJson($public.'?locale=ar')->assertOk()->assertJsonPath('recipe.title', 'وجبة شوفان')
            ->assertJsonPath('recipe.ingredients.0.quantity_grams', 120);
    }
}
