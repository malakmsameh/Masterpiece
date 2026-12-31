<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MealTrackingIntegrityTest extends TestCase
{
    use RefreshDatabase;

    public function test_manual_calories_keep_unknown_macros_and_allow_editing(): void
    {
        $this->travelTo(\Carbon\CarbonImmutable::parse('2026-12-31T10:00:00Z'));
        $this->actingAs(User::factory()->create(), 'sanctum');
        $id = $this->postJson('/api/user/food-logs', [
            'consumed_at' => '2026-12-30T12:00:00', 'timezone' => 'Asia/Amman',
            'servings' => 1, 'notes' => 'Lunch', 'calories' => 320, 'protein' => null,
            'carbohydrates' => 0, 'fat' => null,
        ])->assertCreated()->assertJsonPath('log.protein', null)->assertJsonPath('log.carbohydrates', 0)->json('log.id');
        $this->getJson('/api/user/food-logs?date=2026-12-30&timezone=Asia%2FAmman')
            ->assertOk()->assertJsonPath('days.0.calories', 320)->assertJsonPath('days.0.protein', null);
        $this->patchJson('/api/user/food-logs/'.$id, ['calories' => 350, 'protein' => 15])
            ->assertOk()->assertJsonPath('log.calories', 350)->assertJsonPath('log.protein', 15);
        $this->patchJson('/api/user/food-logs/'.$id, ['protein' => -1])->assertUnprocessable();
    }

    public function test_water_and_fasting_share_the_selected_local_day(): void
    {
        $this->travelTo(\Carbon\CarbonImmutable::parse('2026-12-30T22:10:00Z'));
        $user = User::factory()->create();
        $other = User::factory()->create();
        $other->waterLogs()->create(['amount_ml' => 999, 'logged_at' => '2026-12-30 22:00:00']);
        $user->waterLogs()->create(['amount_ml' => 125, 'logged_at' => '2026-12-30 20:59:00']);
        $user->fastingSessions()->create(['started_at' => '2026-12-30 21:00:00', 'ended_at' => '2026-12-30 22:00:00', 'status' => 'completed']);
        $this->actingAs($user, 'sanctum');
        $range = '?from=2026-12-31&to=2026-12-31&timezone=Asia%2FAmman';
        $this->postJson('/api/user/water-logs', ['amount_ml' => 250, 'timezone' => 'Asia/Amman'])->assertCreated();
        $this->getJson('/api/user/water-logs'.$range)->assertOk()->assertJsonPath('daily_totals.2026-12-31', 250);
        $this->putJson('/api/user/water-logs/today', ['amount_ml' => 375, 'timezone' => 'Asia/Amman'])->assertOk();
        $this->getJson('/api/user/water-logs'.$range)->assertOk()->assertJsonPath('daily_totals.2026-12-31', 375);
        $this->getJson('/api/user/water-logs?from=2026-12-30&to=2026-12-30&timezone=Asia%2FAmman')
            ->assertOk()->assertJsonPath('daily_totals.2026-12-30', 125);
        $this->getJson('/api/user/fasting/sessions'.$range)->assertOk()->assertJsonCount(1, 'sessions');
        $this->postJson('/api/user/water-logs', ['amount_ml' => 250, 'logged_at' => '2027-01-01', 'timezone' => 'Asia/Amman'])
            ->assertUnprocessable()->assertJsonValidationErrors('logged_at');
        $this->getJson('/api/user/water-logs?from=2026-12-01&to=2027-01-02')->assertUnprocessable();
    }

    public function test_manual_grams_are_calculated_and_preserved_as_snapshots(): void
    {
        $ingredient = Ingredient::factory()->create([
            'name' => 'Measured oats', 'name_ar' => 'شوفان', 'default_unit' => 'g',
            'calories_per_100g' => 100, 'protein_per_100g' => 10, 'carbohydrates_per_100g' => 20, 'fat_per_100g' => 3,
        ]);
        $payload = [
            'consumed_at' => '2026-12-26 13:00:00', 'servings' => 1,
            'items' => [['ingredient_id' => $ingredient->id, 'grams' => 50]],
        ];
        $id = $this->actingAs(User::factory()->create(), 'sanctum')->postJson('/api/user/food-logs', $payload)
            ->assertCreated()->assertJsonPath('log.calories', 50)
            ->assertJsonPath('log.items.0.ingredient_snapshot.per_100g.calories', 100)->json('log.id');

        $ingredient->update(['calories_per_100g' => null]);
        $this->patchJson("/api/user/food-logs/$id", ['notes' => 'Keep snapshot', 'calories' => 999])
            ->assertOk()->assertJsonPath('log.calories', 50);
        $this->patchJson("/api/user/food-logs/$id", ['servings' => 2])
            ->assertUnprocessable()->assertJsonValidationErrors('items');
        $this->patchJson("/api/user/food-logs/$id", ['items' => $payload['items']])
            ->assertUnprocessable()->assertJsonValidationErrors('items.0.ingredient_id');
        $payload['items'][0]['grams'] = 0;
        $this->postJson('/api/user/food-logs', $payload)->assertUnprocessable()->assertJsonValidationErrors('items.0.grams');
        $this->assertDatabaseCount('daily_food_log_items', 1);

        $this->deleteJson("/api/user/food-logs/$id")->assertOk();
        $this->assertDatabaseCount('daily_food_log_items', 0);
    }

    public function test_recipe_logs_use_the_server_calculator_on_creation_and_portion_changes(): void
    {
        $user = User::factory()->create();
        $category = Category::create(['name' => 'Test cuisine', 'name_ar' => 'مطبخ', 'description' => 'Test', 'description_ar' => 'اختبار']);
        $recipe = Recipe::factory()->create([
            'category_id' => $category->id, 'title' => 'Lentils', 'title_ar' => 'عدس',
            'description' => 'Test', 'description_ar' => 'اختبار', 'instructions' => 'Cook.', 'instructions_ar' => 'اطبخ.',
            'preparation_time' => 5, 'cooking_time' => 20, 'servings' => 2, 'status' => 'published',
        ]);
        $recipe->translations()->create([
            'locale' => 'en', 'status' => 'approved', 'content_source' => 'manual',
            'title' => 'Measured lentils', 'description' => 'Test recipe', 'instructions' => 'Cook.',
        ]);
        $ingredient = Ingredient::factory()->create([
            'name' => 'Test lentils', 'name_ar' => 'عدس', 'default_unit' => 'g',
            'calories_per_100g' => 100, 'protein_per_100g' => 10, 'carbohydrates_per_100g' => 20, 'fat_per_100g' => 3,
        ]);
        $recipe->ingredients()->create(['ingredient_id' => $ingredient->id, 'quantity' => 400, 'unit' => 'g']);
        $id = $this->actingAs($user, 'sanctum')->postJson('/api/user/food-logs?locale=en', [
            'recipe_id' => $recipe->id, 'consumed_at' => '2026-12-26 13:00:00', 'servings' => 0.5,
            'calories' => 1, 'protein' => 999,
        ])->assertCreated()->assertJsonPath('log.calories', 100)->assertJsonPath('log.protein', 10)->json('log.id');

        $this->patchJson("/api/user/food-logs/$id?locale=en", ['servings' => 2, 'fat' => 999])
            ->assertOk()->assertJsonPath('log.calories', 400)->assertJsonPath('log.fat', 12);
        $this->patchJson("/api/user/food-logs/$id?locale=en", ['calories' => 2, 'notes' => 'Lunch'])
            ->assertOk()->assertJsonPath('log.calories', 400);
    }

    public function test_food_diary_distinguishes_zero_from_empty_and_only_summarizes_owners_logs(): void
    {
        $this->travelTo(\Carbon\CarbonImmutable::parse('2026-12-27T22:00:00Z'));
        $user = User::factory()->create();
        User::factory()->create()->foodLogs()->create([
            'calories' => 900, 'consumed_at' => '2026-12-27 12:00:00', 'servings' => 1,
        ]);
        $this->actingAs($user, 'sanctum');
        $base = '/api/user/food-logs';
        $id = $this->postJson($base, [
            'consumed_at' => '2026-12-26T21:10:00Z', 'timezone' => 'Asia/Amman',
            'calories' => 0, 'servings' => 1,
        ])->assertCreated()->assertJsonPath('log.local_date', '2026-12-27')
            ->assertJsonPath('log.local_time', '00:10')->json('log.id');
        $this->postJson($base, [
            'consumed_at' => '2026-12-28T00:05:00', 'timezone' => 'Asia/Amman',
            'calories' => 230.25, 'servings' => 1,
        ])->assertCreated();
        $range = $base.'?from=2026-12-26&to=2026-12-27&timezone=Asia%2FAmman';
        $this->getJson($range)->assertOk()->assertJsonCount(1, 'logs')->assertJsonCount(2, 'days')
            ->assertJsonPath('days.0.count', 0)->assertJsonPath('days.0.calories', null)
            ->assertJsonPath('days.1.count', 1)->assertJsonPath('days.1.calories', 0)
            ->assertJsonPath('today', '2026-12-28')->assertJsonPath('today_totals.calories', 230.25);
        $this->patchJson("$base/$id", ['consumed_at' => '2026-12-26T08:00:00', 'timezone' => 'Asia/Amman'])
            ->assertOk()->assertJsonPath('log.local_date', '2026-12-26');
        $this->getJson($range)->assertOk()->assertJsonPath('days.0.count', 1)->assertJsonPath('days.1.count', 0);
        $this->actingAs(User::factory()->create(), 'sanctum')->deleteJson("$base/$id")->assertNotFound();
    }

    public function test_food_diary_validates_ranges_and_dates(): void
    {
        $this->travelTo(\Carbon\CarbonImmutable::parse('2026-12-27T22:00:00Z'));
        $this->actingAs(User::factory()->create(), 'sanctum');
        $base = '/api/user/food-logs';
        $this->getJson("$base?from=2026-12-01&to=2026-12-31")->assertOk()->assertJsonCount(31, 'days');
        $this->getJson("$base?from=2026-12-01&to=2027-01-01")->assertUnprocessable()->assertJsonValidationErrors('to');
        $this->getJson("$base?from=2026-12-31&to=2026-12-01")->assertUnprocessable();
        $this->getJson("$base?to=2026-12-28")->assertUnprocessable();
        $this->getJson("$base?timezone=not-a-zone")->assertUnprocessable()->assertJsonValidationErrors('timezone');
        $this->postJson($base, [
            'consumed_at' => '2026-12-29T00:00:00', 'timezone' => 'Asia/Amman', 'calories' => 0, 'servings' => 1,
        ])->assertUnprocessable()->assertJsonValidationErrors('consumed_at');
    }

    public function test_new_plan_returns_database_default_active_status_for_the_calendar(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')->postJson('/api/user/meal-plans', [
            'title' => 'Calendar test', 'plan_type' => 'weekly',
            'start_date' => '2026-12-26', 'end_date' => '2026-12-31',
            'meals' => [['scheduled_date' => '2026-12-26', 'custom_meal_name' => 'Lentils', 'servings' => 1]],
        ])->assertCreated()->assertJsonPath('meal_plan.status', 'active')->assertJsonCount(1, 'meal_plan.meals');
    }

    public function test_date_only_plan_change_validates_the_saved_meals(): void
    {
        $user = User::factory()->create();
        $plan = $user->mealPlans()->create([
            'title' => 'Weekly test', 'plan_type' => 'weekly', 'start_date' => '2026-12-26', 'end_date' => '2026-12-31',
        ]);
        $plan->meals()->create(['scheduled_date' => '2026-12-30', 'custom_meal_name' => 'Lentils']);
        $url = "/api/user/meal-plans/{$plan->id}";

        $this->actingAs($user, 'sanctum')->patchJson($url, ['end_date' => '2026-12-28'])
            ->assertUnprocessable()->assertJsonValidationErrors('meals');
        $this->assertSame('2026-12-31', $plan->fresh()->end_date->toDateString());
        $this->patchJson($url, ['end_date' => '2026-12-28', 'meals' => [
            ['scheduled_date' => '2026-12-28', 'custom_meal_name' => 'Lentils'],
        ]])->assertOk()->assertJsonCount(1, 'meal_plan.meals');
    }
}
