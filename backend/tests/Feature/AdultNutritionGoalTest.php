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

    public function test_estimates_maintenance_without_prescribing_or_persisting_a_target(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user, 'sanctum')->postJson('/api/user/nutrition-goals/preview', $this->inputs)
            ->assertOk()->assertExactJson(['estimate' => ['bmi' => 24.2, 'bmr' => 1618, 'tdee' => 2507], 'recipes' => []]);
        $this->assertNull($user->profile()->first());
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
