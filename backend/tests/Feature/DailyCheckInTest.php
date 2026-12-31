<?php

namespace Tests\Feature;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DailyCheckInTest extends TestCase
{
    use RefreshDatabase;

    public function test_check_ins_are_private_encrypted_and_editable_by_date(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-30T22:00:00Z'));
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $base = '/api/user/daily-check-ins';
        $body = ['timezone' => 'Asia/Amman', 'mood' => 'okay', 'activity_minutes' => 0,
            'sleep_hours' => 7.5, 'notes' => 'Private journal entry'];
        $this->getJson($base)->assertUnauthorized();
        $this->actingAs($owner, 'sanctum')->putJson($base.'/2026-12-31', $body)->assertOk()
            ->assertJsonPath('entry.date', '2026-12-31')->assertJsonPath('entry.activity_minutes', 0)
            ->assertJsonPath('entry.sleep_hours', 7.5)->assertJsonPath('entry.notes', 'Private journal entry');
        $raw = DB::table('daily_check_ins')->where('user_id', $owner->id)->value('notes');
        $this->assertNotSame('Private journal entry', $raw);
        $this->assertNotNull($raw);
        $this->putJson($base.'/2026-12-31', array_replace($body, ['mood' => 'good', 'activity_minutes' => 30]))
            ->assertOk()->assertJsonPath('entry.activity_minutes', 30);
        $this->assertDatabaseCount('daily_check_ins', 1);
        $range = '?from=2026-12-27&to=2027-01-02&timezone=Asia%2FAmman';
        $this->getJson($base.$range)->assertOk()->assertJsonCount(1, 'entries')
            ->assertJsonPath('entries.0.notes', 'Private journal entry');
        $this->actingAs($other, 'sanctum')->getJson($base.$range)->assertOk()->assertJsonCount(0, 'entries');
        $this->deleteJson($base.'/2026-12-31?timezone=Asia%2FAmman')->assertOk();
        $this->assertDatabaseCount('daily_check_ins', 1);
        $this->actingAs($owner, 'sanctum')->deleteJson($base.'/2026-12-31?timezone=Asia%2FAmman')->assertOk();
        $this->assertDatabaseCount('daily_check_ins', 0);
    }

    public function test_check_in_validation_and_blank_entry_removal(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-30T22:00:00Z'));
        $this->actingAs(User::factory()->create(), 'sanctum');
        $base = '/api/user/daily-check-ins';
        $empty = ['timezone' => 'Asia/Amman', 'mood' => null, 'activity_minutes' => null, 'sleep_hours' => null, 'notes' => null];
        $this->putJson($base.'/2027-01-01', $empty)->assertUnprocessable()->assertJsonValidationErrors('check_in_date');
        $this->putJson($base.'/2026-12-31', array_replace($empty, [
            'mood' => 'unknown', 'activity_minutes' => -1, 'sleep_hours' => 25, 'notes' => str_repeat('a', 2001),
        ]))->assertUnprocessable()->assertJsonValidationErrors(['mood', 'activity_minutes', 'sleep_hours', 'notes']);
        $this->putJson($base.'/2026-12-31', array_replace($empty, ['notes' => 'one note']))->assertOk();
        $this->putJson($base.'/2026-12-31', $empty)->assertOk()->assertJsonPath('entry', null);
        $this->assertDatabaseCount('daily_check_ins', 0);
        $this->getJson($base.'?from=2026-12-01&to=2027-01-01')->assertUnprocessable();
        $this->getJson($base.'?timezone=invalid')->assertUnprocessable();
    }
}
