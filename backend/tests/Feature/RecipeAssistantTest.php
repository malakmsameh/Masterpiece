<?php

namespace Tests\Feature;

use App\Models\RecipeAssistantConversation;
use App\Models\Category;
use App\Models\Allergy;
use App\Models\Ingredient;
use App\Models\MealType;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Models\RecipeTranslation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecipeAssistantTest extends TestCase
{
    use RefreshDatabase;

    public function test_chat_conversations_are_authenticated_and_private(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $conversation = RecipeAssistantConversation::create(['user_id' => $owner->id, 'title' => 'Private chat']);

        $this->getJson('/api/user/recipe-assistant/conversations')->assertUnauthorized();
        $this->actingAs($other, 'sanctum')->getJson('/api/user/recipe-assistant/conversations/'.$conversation->id)->assertNotFound();
        $this->actingAs($owner, 'sanctum')->getJson('/api/user/recipe-assistant/conversations/'.$conversation->id)->assertOk()->assertJsonPath('conversation.title', 'Private chat');
    }

    public function test_chat_message_and_database_fallback_are_persisted(): void
    {
        config(['services.groq.api_key' => null]);
        $owner = User::factory()->create();
        $conversation = RecipeAssistantConversation::create(['user_id' => $owner->id, 'title' => 'New chat']);

        $this->actingAs($owner, 'sanctum')->postJson('/api/user/recipe-assistant/conversations/'.$conversation->id.'/messages', ['message' => 'Find a nonexistent recipe'])->assertOk()->assertJsonPath('ai_available', false);
        $this->assertDatabaseHas('recipe_assistant_messages', ['conversation_id' => $conversation->id, 'role' => 'user', 'content' => 'Find a nonexistent recipe']);
        $this->assertDatabaseHas('recipe_assistant_messages', ['conversation_id' => $conversation->id, 'role' => 'assistant']);
    }

    public function test_followup_comparison_uses_recipe_order_and_server_calculations(): void
    {
        config(['services.groq.api_key' => null]);
        $owner = User::factory()->create();
        $category = Category::create(['name'=>'Breakfast','name_ar'=>'فطور','description'=>'Breakfast','description_ar'=>'فطور']);
        $makeRecipe = fn (string $title, int $calories) => $this->makeAssistantRecipe($category, $title, $calories);
        $first=$makeRecipe('Recipe One',100); $middle=$makeRecipe('Recipe Two',200); $third=$makeRecipe('Recipe Three',350);
        $conversation=RecipeAssistantConversation::create(['user_id'=>$owner->id,'title'=>'Recipe comparison','recipe_context'=>[$first->id,$middle->id,$third->id]]);

        $response=$this->actingAs($owner,'sanctum')->postJson('/api/user/recipe-assistant/conversations/'.$conversation->id.'/messages',['message'=>'Compare the first and third']);
        $response->assertOk()->assertJsonPath('recipes.0.id',$first->id)->assertJsonPath('recipes.1.id',$third->id)->assertJsonPath('comparison.0.difference',250);
    }

    public function test_search_uses_database_allergies_and_calorie_filters(): void
    {
        config(['services.groq.api_key' => null]);
        $owner = User::factory()->create();
        $category = Category::create(['name'=>'Breakfast','name_ar'=>'فطور','description'=>'Breakfast','description_ar'=>'فطور']);
        $mealType = MealType::create(['name'=>'Breakfast','name_ar'=>'فطور','slug'=>'breakfast']);
        $lunchType = MealType::create(['name'=>'Lunch','name_ar'=>'غداء','slug'=>'lunch']);
        $egg = Ingredient::create(['name'=>'egg','name_ar'=>'بيض','calories_per_100g'=>155,'protein_per_100g'=>13,'carbohydrates_per_100g'=>1,'fat_per_100g'=>11,'fiber_per_100g'=>0,'default_unit'=>'g']);
        $oats = Ingredient::create(['name'=>'oats','name_ar'=>'شوفان','calories_per_100g'=>389,'protein_per_100g'=>17,'carbohydrates_per_100g'=>66,'fat_per_100g'=>7,'fiber_per_100g'=>11,'default_unit'=>'g']);
        $eggRecipe = $this->makeAssistantRecipe($category, 'Egg breakfast', 150);
        $eggRecipe->mealTypes()->attach($mealType->id);
        RecipeIngredient::create(['recipe_id'=>$eggRecipe->id,'ingredient_id'=>$egg->id,'quantity'=>1,'unit'=>'piece']);
        $oatRecipe = $this->makeAssistantRecipe($category, 'Oat breakfast', 180);
        $oatRecipe->mealTypes()->attach($mealType->id);
        RecipeIngredient::create(['recipe_id'=>$oatRecipe->id,'ingredient_id'=>$oats->id,'quantity'=>50,'unit'=>'g']);
        $missingNutrition = $this->makeAssistantRecipe($category, 'Breakfast with no nutrition', null);
        $missingNutrition->mealTypes()->attach($mealType->id);
        $misclassifiedByCategory = $this->makeAssistantRecipe($category, 'Lunch item in breakfast category', 120);
        $misclassifiedByCategory->mealTypes()->attach($lunchType->id);

        $conversation = RecipeAssistantConversation::create(['user_id'=>$owner->id,'title'=>'Breakfast search']);
        $response = $this->actingAs($owner,'sanctum')->postJson('/api/user/recipe-assistant/conversations/'.$conversation->id.'/messages', ['message'=>'I am allergic to eggs what can I have for breakfast under 200 calories', 'locale'=>'en']);
        $response->assertOk()->assertJsonPath('recipes.0.id',$oatRecipe->id)->assertJsonCount(1,'recipes')->assertJsonPath('excluded_allergens.0','egg');

        $this->actingAs($owner, 'sanctum')->postJson('/api/recipe-assistant/search', [
            'message' => 'im allergic to eggs what can i have', 'locale' => 'en',
        ])->assertOk()->assertJsonPath('recipes.0.id', $oatRecipe->id)
            ->assertJsonCount(1, 'recipes')->assertJsonPath('excluded_allergens.0', 'egg');
    }

    public function test_assistant_records_are_scoped_to_the_requested_locale(): void
    {
        config(['services.groq.api_key' => null]);
        $owner = User::factory()->create();
        $category = Category::create(['name'=>'Breakfast','name_ar'=>'فطور','description'=>'Breakfast','description_ar'=>'فطور']);
        $mealType = MealType::create(['name'=>'Breakfast','name_ar'=>'فطور','slug'=>'breakfast']);
        $oats = Ingredient::create(['name'=>'oats','name_ar'=>'شوفان','default_unit'=>'g']);
        $recipe = $this->makeAssistantRecipe($category, 'Oat breakfast', 150);
        $recipe->mealTypes()->attach($mealType->id);
        RecipeIngredient::create(['recipe_id'=>$recipe->id,'ingredient_id'=>$oats->id,'quantity'=>50,'unit'=>'g']);
        $conversation = RecipeAssistantConversation::create(['user_id'=>$owner->id,'title'=>'Breakfast']);

        $response = $this->actingAs($owner, 'sanctum')->postJson('/api/user/recipe-assistant/conversations/'.$conversation->id.'/messages', ['message'=>'oats breakfast','locale'=>'en']);
        $response->assertOk()->assertJsonPath('locale','en')->assertJsonPath('recipes.0.title','Oat breakfast')
            ->assertJsonMissingPath('recipes.0.title_ar')->assertJsonMissingPath('recipes.0.category.name_ar')
            ->assertJsonMissingPath('recipes.0.ingredients.0.name_ar');
    }

    public function test_assistant_search_does_not_match_using_the_other_locale_column(): void
    {
        config(['services.groq.api_key' => null]);
        $owner = User::factory()->create();
        $category = Category::create(['name'=>'Breakfast','name_ar'=>'فطور','description'=>'Breakfast','description_ar'=>'فطور']);
        $egg = Ingredient::create(['name'=>'egg','name_ar'=>'بيض','default_unit'=>'piece']);
        $recipe = $this->makeAssistantRecipe($category, 'بيض الصباح', 150);
        RecipeIngredient::create(['recipe_id'=>$recipe->id,'ingredient_id'=>$egg->id,'quantity'=>1,'unit'=>'piece']);
        $conversation = RecipeAssistantConversation::create(['user_id'=>$owner->id,'title'=>'بحث عربي']);

        $this->actingAs($owner,'sanctum')->postJson('/api/user/recipe-assistant/conversations/'.$conversation->id.'/messages', ['message'=>'egg','locale'=>'ar'])
            ->assertOk()->assertJsonPath('locale','ar')->assertJsonCount(0,'recipes')->assertJsonCount(0,'matched_ingredients');
    }

    public function test_user_preferences_and_disliked_ingredients_return_only_the_selected_locale(): void
    {
        $owner = User::factory()->create();
        $allergy = Allergy::create(['name'=>'Egg','name_ar'=>'بيض','slug'=>'egg','is_active'=>true]);
        $ingredient = Ingredient::create(['name'=>'Egg','name_ar'=>'بيض','default_unit'=>'piece']);
        $owner->allergies()->attach($allergy->id, ['severity'=>'severe']);
        $owner->dislikedIngredients()->attach($ingredient->id);

        $this->actingAs($owner, 'sanctum')->getJson('/api/user/preferences?locale=ar')->assertOk()
            ->assertJsonPath('allergies.0.name','بيض')->assertJsonPath('allergies.0.locale','ar')
            ->assertJsonMissingPath('allergies.0.name_ar')->assertJsonMissingPath('allergies.0.name_en');
        $this->getJson('/api/user/disliked-ingredients?locale=en')->assertOk()
            ->assertJsonPath('ingredients.0.name','Egg')->assertJsonPath('ingredients.0.locale','en')
            ->assertJsonMissingPath('ingredients.0.name_ar');
    }

    private function makeAssistantRecipe(Category $category, string $title, ?float $calories): Recipe
    {
        $recipe = Recipe::create([
            'category_id'=>$category->id,'title'=>$title,'title_ar'=>$title,'description'=>'Recipe','description_ar'=>'وصفة',
            'instructions'=>'Cook','instructions_ar'=>'اطبخ','preparation_time'=>10,'cooking_time'=>5,'servings'=>2,
            'calories_per_serving'=>$calories,'protein_per_serving'=>10,'carbs_per_serving'=>20,'fat_per_serving'=>5,
            'fiber_per_serving'=>3,'difficulty'=>'easy','source_type'=>'admin','status'=>'published',
        ]);
        foreach (['en' => $title, 'ar' => $title] as $locale => $localizedTitle) {
            RecipeTranslation::create([
                'recipe_id' => $recipe->id,
                'locale' => $locale,
                'title' => $localizedTitle,
                'description' => $locale === 'ar' ? 'وصفة' : 'Recipe',
                'instructions' => $locale === 'ar' ? 'اطبخ' : 'Cook',
                'status' => 'approved',
                'content_source' => 'manual',
                'source_locale' => $locale,
                'content_hash' => str_repeat('a', 64),
                'source_content_hash' => str_repeat('a', 64),
            ]);
        }

        return $recipe;
    }
}
