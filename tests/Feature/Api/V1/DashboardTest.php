<?php

namespace Tests\Feature\Api\V1;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_requires_a_token(): void
    {
        $this->getJson('/api/v1/dashboard')->assertUnauthorized();
    }

    public function test_dashboard_reports_user_and_session_counts(): void
    {
        User::factory()->count(2)->create(['created_at' => now()->subDays(30)]);
        User::factory()->create(['created_at' => now()->subDays(2)]);
        $user = User::factory()->create();

        $token = $user->createToken('web')->plainTextToken;
        $user->createToken('web');

        $response = $this->withToken($token)->getJson('/api/v1/dashboard');

        $response->assertOk()->assertExactJson([
            'data' => [
                'users_total' => 4,
                'users_last_7_days' => 2,
                'active_sessions' => 2,
            ],
        ]);
    }

    public function test_dashboard_does_not_count_expired_or_other_users_sessions(): void
    {
        $user = User::factory()->create();
        $user->createToken('web');
        User::factory()->create()->createToken('web');

        $this->travel(31)->days();

        $token = $user->createToken('web')->plainTextToken;

        $this->withToken($token)->getJson('/api/v1/dashboard')
            ->assertOk()
            ->assertJsonPath('data.active_sessions', 1);
    }

    public function test_dashboard_reuses_user_counts_for_a_minute(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('web')->plainTextToken;

        $this->withToken($token)->getJson('/api/v1/dashboard')->assertJsonPath('data.users_total', 1);

        User::factory()->create();

        $this->withToken($token)->getJson('/api/v1/dashboard')->assertJsonPath('data.users_total', 1);

        $this->travel(61)->seconds();

        $this->withToken($token)->getJson('/api/v1/dashboard')->assertJsonPath('data.users_total', 2);
    }
}
