<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdultNutritionGoalTest extends TestCase
{
    use RefreshDatabase;

    private array $inputs = [
        'adult_confirmation' => 'yes', 'age' => 30, 'height' => 170, 'weight' => 70,
        'sex' => 'male', 'activity' => 'moderate', 'goal' => 'lose',
    ];

    public function test_goal_only_profile_can_be_saved_and_cleared_without_measurements(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user, 'sanctum')->patchJson('/api/user', ['fitness_goal' => 'balanced'])
            ->assertOk()->assertJsonPath('user.profile.fitness_goal', 'balanced')
            ->assertJsonPath('user.profile.height_cm', null);
        $this->patchJson('/api/user', ['fitness_goal' => null])
            ->assertOk()->assertJsonPath('user.profile.fitness_goal', null);
    }

    public function test_estimates_maintenance_without_prescribing_or_persisting_a_target(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user, 'sanctum')->postJson('/api/user/nutrition-goals/preview', $this->inputs)
            ->assertOk()->assertExactJson(['estimate' => ['bmi' => 24.2, 'bmi_category' => 'healthy_weight', 'bmr' => 1618, 'tdee' => 2507], 'recipes' => []]);
        $this->assertNull($user->profile()->first());
    }

    public function test_balanced_goal_uses_the_unrounded_bmi_for_classification(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/user/nutrition-goals/preview', [
                ...$this->inputs, 'goal' => 'balanced', 'height' => 200, 'weight' => 99.9,
            ])->assertOk()->assertJsonPath('estimate.bmi', 25)->assertJsonPath('estimate.bmi_category', 'healthy_weight');
    }

    public function test_rejects_minors_unconfirmed_requests_and_invalid_inputs(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/user/nutrition-goals/preview', [
                ...$this->inputs, 'adult_confirmation' => 'no', 'age' => 17, 'sex' => '', 'height' => 0,
            ])->assertUnprocessable()->assertJsonValidationErrors(['adult_confirmation', 'age', 'sex', 'height']);
    }

    public function test_known_minor_cannot_override_saved_age(): void
    {
        $user = User::factory()->create(['date_of_birth' => now()->subYears(16)]);
        $this->actingAs($user, 'sanctum')->postJson('/api/user/nutrition-goals/preview', $this->inputs)->assertUnprocessable();
    }
}
