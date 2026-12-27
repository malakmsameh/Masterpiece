<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Models\RecipeTranslation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiPhaseFourTest extends TestCase
{
    use RefreshDatabase;

    public function test_prompt_management_is_admin_only_versioned_and_restores_previous_content(): void
    {
        $this->getJson('/api/admin/ai-prompts')->assertUnauthorized();
        $admin = Admin::create(['name' => 'Prompt Admin', 'email' => 'prompt-admin@example.test', 'password' => 'password', 'is_active' => true]);
        $this->actingAs($admin, 'sanctum');

        $this->putJson('/api/admin/ai-prompts/chatbot', ['prompt' => 'First distinct chatbot instruction, concise tone.'])->assertOk()->assertJsonPath('active_version', 1);
        $this->putJson('/api/admin/ai-prompts/chatbot', ['prompt' => 'Second distinct chatbot instruction, warm tone.'])->assertOk()->assertJsonPath('active_version', 2);
        $this->postJson('/api/admin/ai-prompts/chatbot/restore-version', ['version' => 1])->assertOk()->assertJsonPath('active_version', 3)->assertJsonPath('prompt', 'First distinct chatbot instruction, concise tone.');
        $this->postJson('/api/admin/ai-prompts/chatbot/restore-default', [])->assertOk()->assertJsonPath('active_version', 4);
        $this->getJson('/api/admin/ai-prompts/chatbot/history')->assertOk()->assertJsonCount(4, 'versions')->assertJsonPath('versions.1.restored_from_version', 1);
        $this->putJson('/api/admin/ai-prompts/recipe_translator', ['prompt' => 'gsk_123456789012345678901234567890123456'])->assertUnprocessable();
    }

    public function test_recipe_generator_uses_saved_prompt_and_returns_a_preview_without_persisting_it(): void
    {
        config(['services.groq.api_key' => 'test-key']);
        Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $user = User::factory()->create();
        $admin = Admin::create(['name' => 'Admin', 'email' => 'generator-admin@example.test', 'password' => 'password', 'is_active' => true]);
        $this->actingAs($admin, 'sanctum')->putJson('/api/admin/ai-prompts/public_recipe_generator', ['prompt' => 'Favor quick breakfast recipes with clear steps.'])->assertOk();
        $user->forceFill(['status' => 'active'])->save();
        \Illuminate\Support\Facades\Auth::forgetGuards();
        $this->withHeader('Authorization', 'Bearer '.$user->createToken('generator-test')->plainTextToken);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'title' => 'فطور الشوفان', 'description' => 'وصف', 'category_id' => 1,
            'preparation_time' => 5, 'cooking_time' => 10, 'servings' => 2,
            'difficulty' => 'easy', 'dietary_information' => ['vegetarian'],
            'ingredients' => [['name' => 'شوفان', 'quantity' => '50', 'unit' => 'غ', 'notes' => '', 'source_index' => 0, 'approximate' => true]],
            'instructions' => ['اخلط المكونات.', 'اطبخها.'],
        ], JSON_UNESCAPED_UNICODE)]]], 'usage' => ['prompt_tokens' => 30, 'completion_tokens' => 40, 'total_tokens' => 70]], 200)]);

        $response = $this->postJson('/api/ai-recipes/generate', ['locale' => 'ar', 'mode' => 'ingredients', 'ingredients' => [['name' => 'oats', 'qty' => '50', 'unit' => 'g']], 'ingredient_policy' => 'only_available'])
            ->assertOk()->assertJsonPath('recipe.title', 'فطور الشوفان')->assertJsonPath('recipe.nutrition', null)->assertJsonPath('recipe.publication_status', 'generated_preview')
            ->assertJsonPath('recipe.ingredients.0.availability', 'available')->assertJsonPath('quota.tier', 'free')
            ->assertJsonPath('quota.limit', 10)->assertJsonPath('quota.used', 1);
        $this->assertSame(0, Recipe::count());
        $this->assertDatabaseHas('ai_generation_usages', ['user_id' => $user->id, 'mode' => 'ingredients', 'status' => 'success', 'total_tokens' => 70]);
        Http::assertSent(fn ($request) => str_contains($request['messages'][0]['content'], 'Favor quick breakfast recipes')
            && $request['response_format']['type'] === 'json_object');
    }

    public function test_malformed_generator_response_returns_a_bounded_error_without_exposing_credentials(): void
    {
        config(['services.groq.api_key' => 'do-not-expose-this-test-key']);
        Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $user = User::factory()->create();
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => '{not-json']]]], 200)]);

        $user->forceFill(['status' => 'active'])->save();
        $response = $this->withHeader('Authorization', 'Bearer '.$user->createToken('generator-failure')->plainTextToken)->postJson('/api/ai-recipes/generate', ['locale' => 'en', 'mode' => 'ingredients', 'ingredients' => [['name' => 'oats']]])
            ->assertStatus(502)->assertJsonPath('message', 'The recipe generator returned an incomplete or inconsistent result. Nothing was saved; please try again.');
        $this->assertStringNotContainsString('do-not-expose-this-test-key', $response->getContent());
    }

    public function test_guest_can_generate_a_natural_language_recipe_and_usage_is_recorded(): void
    {
        config(['services.groq.api_key' => 'test-key', 'ai.generator.guest_daily_limit' => 2]);
        Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'title' => 'Chickpea toast', 'description' => 'A quick breakfast.', 'category_id' => 1,
            'preparation_time' => 5, 'cooking_time' => 5, 'servings' => 2, 'difficulty' => 'easy', 'dietary_information' => ['vegetarian'],
            'ingredients' => [['name' => 'bread', 'quantity' => '2', 'unit' => 'slices', 'notes' => '', 'source_index' => null, 'approximate' => true]],
            'instructions' => ['Toast the bread.', 'Serve warm.'],
        ])]]], 'usage' => ['prompt_tokens' => 20, 'completion_tokens' => 30, 'total_tokens' => 50]], 200)]);

        $response = $this->postJson('/api/ai-recipes/generate', ['locale' => 'en', 'mode' => 'describe', 'description' => 'Quick vegetarian breakfast', 'servings' => 2])
            ->assertOk()->assertJsonPath('recipe.title', 'Chickpea toast')->assertJsonPath('recipe.ingredients.0.availability', 'unspecified')
            ->assertJsonPath('quota.tier', 'guest')->assertJsonPath('quota.used', 1);
        $this->assertNotNull($response->getCookie('tabkha_ai_guest', false));
        $this->assertDatabaseHas('ai_generation_usages', ['user_id' => null, 'mode' => 'describe', 'status' => 'success', 'total_tokens' => 50]);
        $this->assertSame(0, Recipe::count());
    }

    public function test_provider_connection_failure_returns_service_unavailable_and_releases_guest_allowance(): void
    {
        config(['services.groq.api_key' => 'test-key', 'ai.generator.guest_daily_limit' => 2, 'ai.generator.guest_ip_daily_limit' => 20]);
        Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        Http::fake(['api.groq.com/*' => Http::failedConnection()]);

        $this->postJson('/api/ai-recipes/generate', [
            'locale' => 'en', 'mode' => 'describe', 'description' => 'Quick breakfast',
        ])->assertStatus(502)->assertJsonPath('message', 'The recipe service is temporarily unavailable. Please try again shortly.');

        $this->assertDatabaseHas('ai_generation_usages', ['mode' => 'describe', 'status' => 'failure', 'failure_code' => 'provider_connection_failure']);
        $this->assertSame(0, (int) \Illuminate\Support\Facades\DB::table('ai_generation_quota_counters')->sum('reserved_count'));
    }

    public function test_guest_quota_is_server_enforced_across_requests_and_public_api_validates_inputs(): void
    {
        config(['services.groq.api_key' => 'test-key', 'ai.generator.guest_daily_limit' => 1, 'ai.generator.guest_ip_daily_limit' => 20]);
        Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'title' => 'Toast', 'description' => 'Breakfast.', 'category_id' => 1, 'preparation_time' => 5, 'cooking_time' => 5,
            'servings' => 2, 'difficulty' => 'easy', 'dietary_information' => [], 'ingredients' => [['name' => 'bread', 'quantity' => '2', 'unit' => 'slices', 'notes' => '', 'source_index' => null, 'approximate' => true]], 'instructions' => ['Toast bread.', 'Serve it.'],
        ])]]]], 200)]);
        $guestId = (string) \Illuminate\Support\Str::uuid();
        $guestCookie = $guestId.'.'.hash_hmac('sha256', $guestId, (string) config('app.key'));
        $this->withCredentials()->withUnencryptedCookie('tabkha_ai_guest', $guestCookie);
        $first = $this->postJson('/api/ai-recipes/generate', ['locale' => 'en', 'mode' => 'describe', 'description' => 'Quick breakfast'])->assertOk();
        $this->postJson('/api/ai-recipes/generate', ['locale' => 'en', 'mode' => 'describe', 'description' => 'Another breakfast'])
            ->assertStatus(429)->assertJsonPath('quota.remaining', 0);
        $this->assertSame(1, \App\Models\AiGenerationUsage::where('status', 'success')->count());
        $this->postJson('/api/ai-recipes/generate', ['locale' => 'en', 'mode' => 'ingredients', 'ingredients' => []])->assertUnprocessable();
        $this->postJson('/api/ai-recipes/generate', ['locale' => 'ar', 'mode' => 'describe', 'description' => 'x'])
            ->assertUnprocessable()->assertJsonPath('errors.description.0', 'يجب ألا يقل طول وصف الوصفة المطلوبة عن 3 أحرف.');
    }

    public function test_ingredient_mode_separates_available_and_additional_items_and_respects_request_limits(): void
    {
        config(['services.groq.api_key' => 'test-key']);
        Category::create(['name' => 'Dinner', 'name_ar' => 'عشاء', 'description' => '', 'description_ar' => '']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'title' => 'Rice bowl', 'description' => 'A quick bowl.', 'category_id' => 1, 'preparation_time' => 10, 'cooking_time' => 15,
            'servings' => 4, 'difficulty' => 'easy', 'dietary_information' => [],
            'ingredients' => [
                ['name' => 'rice', 'quantity' => '100', 'unit' => 'g', 'notes' => '', 'source_index' => 0, 'approximate' => true],
                ['name' => 'lemon', 'quantity' => '1', 'unit' => 'piece', 'notes' => '', 'source_index' => null, 'approximate' => true],
            ],
            'instructions' => ['Cook the rice.', 'Add lemon and serve.'],
        ])]]]], 200)]);
        $response = $this->postJson('/api/ai-recipes/generate', [
            'locale' => 'en', 'mode' => 'ingredients', 'ingredients' => [['name' => 'rice', 'qty' => '100', 'unit' => 'g']],
            'servings' => 4, 'max_time' => 30, 'avoid' => ['garlic'], 'dietary_preferences' => ['vegetarian'],
            'ingredient_policy' => 'allow_additional',
        ])->assertOk()->assertJsonPath('recipe.servings', 4)->assertJsonPath('recipe.available_ingredients.0.available_quantity', '100 g')
            ->assertJsonPath('recipe.additional_ingredients.0.name', 'lemon');
        Http::assertSent(fn ($request) => str_contains($request['messages'][1]['content'], 'vegetarian') && str_contains($request['messages'][1]['content'], '100'));
    }

    public function test_excluded_ingredients_in_ai_output_are_rejected_and_failed_attempts_do_not_consume_user_allowance(): void
    {
        config(['services.groq.api_key' => 'test-key']);
        Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $user = User::factory()->create(['status' => 'active']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'title' => 'Egg toast', 'description' => 'Toast with egg.', 'category_id' => 1, 'preparation_time' => 5, 'cooking_time' => 5,
            'servings' => 2, 'difficulty' => 'easy', 'dietary_information' => [], 'ingredients' => [['name' => 'egg', 'quantity' => '1', 'unit' => 'piece', 'notes' => '', 'source_index' => null, 'approximate' => true]], 'instructions' => ['Cook the egg.', 'Serve warm.'],
        ])]]]], 200)]);
        $token = $user->createToken('excluded-ingredient-test')->plainTextToken;
        $this->withHeader('Authorization', 'Bearer '.$token)->postJson('/api/ai-recipes/generate', [
            'locale' => 'en', 'mode' => 'describe', 'description' => 'Breakfast without eggs', 'avoid' => ['egg'],
        ])->assertStatus(502)->assertJsonPath('message', 'The recipe generator returned an incomplete or inconsistent result. Nothing was saved; please try again.');

        $quotaKey = hash_hmac('sha256', 'user-quota:'.$user->id, (string) config('app.key'));
        $this->assertDatabaseHas('ai_generation_usages', ['user_id' => $user->id, 'status' => 'failure']);
        $this->assertDatabaseHas('ai_generation_quota_counters', ['quota_key' => $quotaKey, 'reserved_count' => 0]);
    }

    public function test_admin_usage_summary_requires_admin_and_reports_tokens_and_provider_failures(): void
    {
        $this->getJson('/api/admin/ai-usage')->assertUnauthorized();
        $admin = Admin::create(['name' => 'Usage Admin', 'email' => 'usage-admin@example.test', 'password' => 'password', 'is_active' => true]);
        \App\Models\AiGenerationUsage::query()->create(['mode' => 'describe', 'status' => 'success', 'provider' => 'groq', 'model' => 'test-model', 'prompt_tokens' => 10, 'completion_tokens' => 5, 'total_tokens' => 15]);
        \App\Models\AiGenerationUsage::query()->create(['mode' => 'ingredients', 'status' => 'failure', 'provider' => 'groq', 'model' => 'test-model', 'failure_code' => 'provider_http_503']);
        $this->actingAs($admin, 'sanctum')->getJson('/api/admin/ai-usage')->assertOk()
            ->assertJsonPath('totals.requests', 2)->assertJsonPath('totals.total_tokens', 15)->assertJsonPath('totals.failed', 1);
    }

    public function test_active_plan_feature_provides_premium_generator_allowance_without_billing_code(): void
    {
        $user = User::factory()->create(['status' => 'active']);
        $planId = \Illuminate\Support\Facades\DB::table('subscription_plans')->insertGetId(['name' => 'Test Plus', 'price' => 0, 'currency' => 'JOD', 'billing_cycle' => 'month', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);
        $featureId = \Illuminate\Support\Facades\DB::table('features')->insertGetId(['name' => 'AI Recipe Generator', 'slug' => 'ai_recipe_generator', 'created_at' => now(), 'updated_at' => now()]);
        \Illuminate\Support\Facades\DB::table('plan_features')->insert(['subscription_plan_id' => $planId, 'feature_id' => $featureId, 'usage_limit' => 25, 'created_at' => now(), 'updated_at' => now()]);
        \Illuminate\Support\Facades\DB::table('subscriptions')->insert(['user_id' => $user->id, 'subscription_plan_id' => $planId, 'start_date' => now()->subDay(), 'end_date' => now()->addMonth(), 'status' => 'active', 'created_at' => now(), 'updated_at' => now()]);
        $token = $user->createToken('premium-quota-test')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)->getJson('/api/ai-recipes/quota?locale=en')
            ->assertOk()->assertJsonPath('quota.tier', 'premium')->assertJsonPath('quota.limit', 25)->assertJsonPath('quota.remaining', 25);
    }

    public function test_ai_translator_handles_both_directions_and_saves_only_after_admin_action(): void
    {
        config(['services.groq.api_key' => 'test-key']);
        $category = Category::create(['name' => 'Breakfast', 'name_ar' => 'فطور', 'description' => '', 'description_ar' => '']);
        $ingredient = Ingredient::create(['name' => 'clove', 'name_ar' => 'فص', 'default_unit' => 'piece']);
        $recipe = Recipe::create([
            'category_id' => $category->id, 'title' => 'Garlic toast', 'title_ar' => 'خبز بالثوم',
            'description' => 'Toast with garlic', 'description_ar' => 'خبز محمص بالثوم',
            'instructions' => 'Bake for 12 minutes at 180°C.', 'instructions_ar' => 'اخبزه ١٢ دقيقة عند ١٨٠ درجة.',
            'preparation_time' => 4, 'cooking_time' => 12, 'servings' => 2, 'status' => 'published',
        ]);
        $line = RecipeIngredient::create(['recipe_id' => $recipe->id, 'ingredient_id' => $ingredient->id, 'quantity' => 2, 'unit' => 'piece', 'notes' => '12 cloves', 'notes_ar' => '١٢ فصاً']);
        $english = RecipeTranslation::create(['recipe_id' => $recipe->id, 'locale' => 'en', 'title' => 'Garlic toast', 'description' => 'Toast with garlic', 'instructions' => 'Bake for 12 minutes at 180°C.', 'status' => 'needs_review']);
        $arabic = RecipeTranslation::create(['recipe_id' => $recipe->id, 'locale' => 'ar', 'title' => 'خبز بالثوم', 'description' => 'خبز محمص بالثوم', 'instructions' => 'اخبزه ١٢ دقيقة عند ١٨٠ درجة.', 'status' => 'needs_review']);
        foreach ([$english, $arabic] as $translation) {
            $translation->ingredientUnits()->create(['recipe_ingredient_id' => $line->id, 'unit_label' => $translation->locale === 'en' ? 'piece' : 'قطعة']);
        }
        $admin = Admin::create(['name' => 'Translator', 'email' => 'translator@example.test', 'password' => 'password', 'is_active' => true]);
        $this->actingAs($admin, 'sanctum');
        $this->putJson('/api/admin/ai-prompts/recipe_translator', ['prompt' => 'Use an accurate Levantine cooking vocabulary.'])->assertOk();
        $englishToArabic = ['title' => 'خبز بالثوم', 'description' => 'خبز محمص بالثوم', 'instructions' => 'اخبزه ١٢ دقيقة عند ١٨٠ درجة.', 'nutrition_note' => '', 'ingredient_units' => [['recipe_ingredient_id' => $line->id, 'unit_label' => 'قطعة', 'notes' => '١٢ فصاً']]];
        $arabicToEnglish = ['title' => 'Garlic toast', 'description' => 'Toasted bread with garlic', 'instructions' => 'Bake for 12 minutes at 180°C.', 'nutrition_note' => '', 'ingredient_units' => [['recipe_ingredient_id' => $line->id, 'unit_label' => 'piece', 'notes' => '12 cloves']]];
        Http::fakeSequence()->push(['choices' => [['message' => ['content' => json_encode($englishToArabic, JSON_UNESCAPED_UNICODE)]]]], 200)
            ->push(['choices' => [['message' => ['content' => json_encode($arabicToEnglish, JSON_UNESCAPED_UNICODE)]]]], 200);

        $this->postJson("/api/admin/recipes/{$recipe->id}/translations/ar/generate", ['source_locale' => 'en'])->assertOk()->assertJsonPath('saved', false)->assertJsonPath('proposal.title', 'خبز بالثوم');
        $englishProposal = $this->postJson("/api/admin/recipes/{$recipe->id}/translations/en/generate", ['source_locale' => 'ar']);
        $this->assertSame(200, $englishProposal->status(), json_encode($englishProposal->json()));
        $englishProposal->assertJsonPath('saved', false)->assertJsonPath('proposal.title', 'Garlic toast');
        Http::assertSent(fn ($request) => str_contains($request['messages'][0]['content'], 'accurate Levantine cooking vocabulary'));
        $this->assertSame('خبز بالثوم', $arabic->fresh()->title);
        $this->assertSame('needs_review', $arabic->fresh()->status);

        $this->putJson("/api/admin/recipes/{$recipe->id}/translations/ar", [
            ...$englishToArabic, 'content_source' => 'AI', 'source_locale' => 'en', 'source_translation_id' => $english->id,
            'confirm_overwrite' => true,
        ])->assertOk()->assertJsonPath('translation.status', 'needs_review');
        $this->assertDatabaseHas('recipe_translations', ['id' => $arabic->id, 'title' => 'خبز بالثوم', 'status' => 'needs_review']);
    }
}
