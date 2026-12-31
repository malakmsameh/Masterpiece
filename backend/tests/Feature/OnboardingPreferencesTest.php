<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OnboardingPreferencesTest extends TestCase
{
    use RefreshDatabase;

    public function test_onboarding_saves_optional_details_and_estimates_without_prescribing_target(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user, 'sanctum')->putJson('/api/user/weekly-planner/preferences', [
            'goal'=>'balanced','adult_confirmed'=>true,'about'=>[
                'date_of_birth'=>now()->subYears(30)->toDateString(),
                'height_cm'=>170,'current_weight'=>70,'gender'=>'male','activity_level'=>'moderate',
            ],
        ])->assertOk()->assertJsonPath('preferences.goal','balanced')
            ->assertJsonPath('estimate.bmi',24.2)->assertJsonPath('estimate.tdee',2507)
            ->assertJsonPath('preferences.daily_target',null);
        $this->assertDatabaseHas('user_profiles',['user_id'=>$user->id,'height_cm'=>170,'current_weight'=>70]);
        $this->getJson('/api/user/weekly-planner/sample')->assertOk()->assertJsonCount(0,'meals');
        $this->assertDatabaseCount('weekly_planner_usage',0);
    }

    public function test_estimated_target_is_server_calculated_and_opt_in(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user,'sanctum')->putJson('/api/user/weekly-planner/preferences',[
            'goal'=>'maintain','adult_confirmed'=>true,'use_estimated_target'=>true,'about'=>[
                'date_of_birth'=>now()->subYears(30)->toDateString(),
                'height_cm'=>170,'current_weight'=>70,'gender'=>'male','activity_level'=>'moderate',
            ],
        ])->assertOk()->assertJsonPath('estimate.bmi_category','healthy_weight')
          ->assertJsonPath('estimate.tdee',2507)->assertJsonPath('preferences.daily_target',2507);
        $this->assertDatabaseHas('user_profiles',['user_id'=>$user->id,'daily_calorie_target'=>2507]);
    }

    public function test_incomplete_measurements_do_not_create_an_estimate_target(): void
    {
        $user=User::factory()->create();
        $this->actingAs($user,'sanctum')->putJson('/api/user/weekly-planner/preferences',[
            'goal'=>'balanced','adult_confirmed'=>false,'use_estimated_target'=>true,
        ])->assertOk()->assertJsonPath('estimate',null)->assertJsonPath('preferences.daily_target',null);
    }

    public function test_arabic_style_is_account_scoped_and_validated(): void
    {
        $first=User::factory()->create();$second=User::factory()->create();
        $this->actingAs($first,'sanctum')->putJson('/api/user/weekly-planner/preferences',[
            'goal'=>'balanced','adult_confirmed'=>false,'about'=>['gender'=>'female','arabic_style'=>'levantine'],
        ])->assertOk()->assertJsonPath('about.arabic_style','levantine');
        $this->assertSame('levantine',$first->fresh()->arabic_style);
        $this->assertNull($second->fresh()->arabic_style);
        $this->patchJson('/api/user',['arabic_style'=>'formal'])->assertOk()->assertJsonPath('user.arabic_style','formal');
        $this->patchJson('/api/user',['arabic_style'=>'invalid'])->assertUnprocessable();
    }

    public function test_minor_cannot_save_weight_goal_by_entering_a_younger_birth_date(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user,'sanctum')->putJson('/api/user/weekly-planner/preferences',[
            'goal'=>'lose','adult_confirmed'=>true,'about'=>['date_of_birth'=>now()->subYears(17)->toDateString()],
        ])->assertUnprocessable();
        $this->assertDatabaseMissing('weekly_planner_preferences',['user_id'=>$user->id]);
    }

    public function test_optional_profile_can_be_skipped_and_sample_requires_authentication(): void
    {
        $this->getJson('/api/user/weekly-planner/sample')->assertUnauthorized();
        $user=User::factory()->create();
        $this->actingAs($user,'sanctum')->putJson('/api/user/weekly-planner/preferences',[
            'goal'=>'balanced','adult_confirmed'=>false,'about'=>[
                'date_of_birth'=>null,'gender'=>null,'height_cm'=>null,'current_weight'=>null,'activity_level'=>null,
            ],
        ])->assertOk()->assertJsonPath('estimate',null);
        $this->assertNull($user->profile()->first());
    }

    public function test_free_preview_returns_at_most_one_day_and_plus_gate_blocks_three_meals(): void
    {
        $user=User::factory()->create();
        $category=\App\Models\Category::factory()->create(['name'=>'Test cuisine','name_ar'=>'Test Arabic','description'=>'Test','description_ar'=>'Test']);
        $ingredient=\App\Models\Ingredient::factory()->create(['name'=>'Test ingredient','name_ar'=>'Test','default_unit'=>'g','calories_per_100g'=>100,'protein_per_100g'=>10,'carbohydrates_per_100g'=>10,'fat_per_100g'=>2,'fiber_per_100g'=>1]);
        for ($i=0;$i<3;$i++) {
            $recipe=\App\Models\Recipe::factory()->create(['category_id'=>$category->id,'status'=>'published','servings'=>1,'title'=>'Original '. $i,'title_ar'=>'Original','description'=>'Test','description_ar'=>'Test','instructions'=>'Cook','instructions_ar'=>'Cook','preparation_time'=>5,'cooking_time'=>10]);
            $recipe->translations()->create(['locale'=>'en','status'=>'approved','title'=>'Dish '.$i,'instructions'=>'Cook.']);
            $recipe->ingredients()->create(['ingredient_id'=>$ingredient->id,'quantity'=>100,'unit'=>'g']);
        }
        $this->mock(\App\Services\AiCompletionService::class,fn ($mock)=>$mock->shouldReceive('json')->once()->andReturn(null));
        $this->actingAs($user,'sanctum')->postJson('/api/user/weekly-planner/preview?locale=en',[
            'start_date'=>now()->toDateString(),'meals_per_day'=>3,
        ])->assertForbidden();
        $this->postJson('/api/user/weekly-planner/preview?locale=en',[
            'start_date'=>now()->toDateString(),'meals_per_day'=>1,
        ])->assertOk()->assertJsonCount(1,'days')->assertJsonPath('end_date',now()->toDateString());
        $this->getJson('/api/user/weekly-planner/sample?locale=en')->assertOk()->assertJsonCount(3,'meals');
    }
}
