<?php

namespace Tests\Feature\Api\V1;

use Tests\TestCase;

class StatusTest extends TestCase
{
    public function test_status_endpoint_reports_ok_as_json(): void
    {
        $response = $this->getJson('/api/v1/status');

        $response->assertOk()
            ->assertJsonStructure(['status', 'app', 'time'])
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('app', config('app.name'));
    }

    public function test_unknown_api_route_returns_json_not_found(): void
    {
        $response = $this->get('/api/v1/does-not-exist');

        $response->assertNotFound()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonStructure(['message']);
    }

    public function test_health_endpoint_is_available(): void
    {
        $this->get('/up')->assertOk();
    }
}
