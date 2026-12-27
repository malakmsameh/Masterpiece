<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FastingStatusTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_reports_the_signed_in_users_active_fast_even_outside_the_history_window(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $otherUser->fastingSessions()->create(['started_at' => now(), 'status' => 'active']);

        $this->actingAs($user, 'sanctum');
        $this->getJson('/api/user/fasting/schedule')->assertOk()->assertJsonPath('active_session', null);
        $id = $this->postJson('/api/user/fasting/sessions')->assertCreated()->json('session.id');
        $user->fastingSessions()->whereKey($id)->update(['started_at' => now()->subDays(8)]);

        $this->getJson('/api/user/fasting/sessions?from='.now()->subDays(7)->toDateString())
            ->assertOk()->assertJsonCount(0, 'sessions');
        $this->getJson('/api/user/fasting/schedule')->assertOk()->assertJsonPath('active_session.id', $id);

        $this->patchJson("/api/user/fasting/sessions/{$id}/finish")->assertOk();
        $this->getJson('/api/user/fasting/schedule')->assertOk()->assertJsonPath('active_session', null);
    }
}
