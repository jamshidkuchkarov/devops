<?php

namespace Tests\Feature\Api\V1;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserTest extends TestCase
{
    use RefreshDatabase;

    public function test_users_require_a_token(): void
    {
        $this->getJson('/api/v1/users')->assertUnauthorized();
    }

    public function test_users_are_forbidden_to_accounts_without_administrator_rights(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAsToken($user);

        $this->getJson('/api/v1/users')->assertForbidden();
        $this->getJson("/api/v1/users/{$other->id}")->assertForbidden();
        $this->postJson('/api/v1/users', $this->validPayload())->assertForbidden();
        $this->patchJson("/api/v1/users/{$other->id}", ['name' => 'Changed'])->assertForbidden();
        $this->patchJson("/api/v1/users/{$user->id}", ['is_admin' => true])->assertForbidden();
        $this->deleteJson("/api/v1/users/{$other->id}")->assertForbidden();

        $this->assertSame(2, User::count());
        $this->assertFalse($user->fresh()->is_admin);
    }

    public function test_registration_cannot_grant_administrator_rights(): void
    {
        $this->postJson('/api/v1/auth/register', [...$this->validPayload(), 'is_admin' => true])
            ->assertCreated()
            ->assertJsonPath('data.is_admin', false);

        $this->assertFalse(User::firstOrFail()->is_admin);
    }

    public function test_administrator_lists_users_newest_first_page_by_page(): void
    {
        $admin = User::factory()->admin()->create();
        $users = User::factory()->count(4)->create();
        $this->actingAsToken($admin);

        $firstPage = $this->getJson('/api/v1/users?per_page=3')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonStructure(['data' => [['id', 'name', 'email', 'is_admin', 'created_at']], 'meta' => ['next_cursor', 'prev_cursor']])
            ->assertJsonPath('data.0.id', $users[3]->id)
            ->assertJsonMissingPath('data.0.password');

        $this->getJson('/api/v1/users?per_page=3&cursor='.$firstPage->json('meta.next_cursor'))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.1.id', $admin->id)
            ->assertJsonPath('meta.next_cursor', null);
    }

    public function test_administrator_searches_users_by_name_or_email(): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Admin', 'email' => 'admin@example.com']);
        $byName = User::factory()->create(['name' => 'Zarina Karimova', 'email' => 'z@example.com']);
        $byEmail = User::factory()->create(['name' => 'Bobur', 'email' => 'karimov@example.com']);
        User::factory()->create(['name' => 'Someone Else', 'email' => 'other@example.com']);
        $this->actingAsToken($admin);

        $this->getJson('/api/v1/users?search=KARIM')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $byEmail->id)
            ->assertJsonPath('data.1.id', $byName->id);
    }

    public function test_user_list_validates_its_query(): void
    {
        $this->actingAsToken(User::factory()->admin()->create());

        $this->getJson('/api/v1/users?per_page=1000')->assertUnprocessable()->assertJsonValidationErrors(['per_page']);
        $this->getJson('/api/v1/users?search=ab')->assertUnprocessable()->assertJsonValidationErrors(['search']);
        $this->getJson('/api/v1/users?search='.urlencode('  '))->assertOk();
    }

    public function test_administrator_creates_a_user(): void
    {
        $this->actingAsToken(User::factory()->admin()->create());

        $this->postJson('/api/v1/users', [...$this->validPayload(), 'email' => 'New@Example.com', 'is_admin' => true])
            ->assertCreated()
            ->assertJsonPath('data.email', 'new@example.com')
            ->assertJsonPath('data.is_admin', true);

        $user = User::where('email', 'new@example.com')->firstOrFail();
        $this->assertTrue(Hash::check('secret-password', $user->password));
        $this->assertTrue($user->is_admin);
    }

    public function test_creating_a_user_validates_its_input(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAsToken($admin);

        $this->postJson('/api/v1/users', [
            'name' => '',
            'email' => $admin->email,
            'password' => 'short',
            'password_confirmation' => 'different',
        ])->assertUnprocessable()->assertJsonValidationErrors(['name', 'email', 'password']);

        $this->assertSame(1, User::count());
    }

    public function test_administrator_views_a_user(): void
    {
        $user = User::factory()->create();
        $this->actingAsToken(User::factory()->admin()->create());

        $this->getJson("/api/v1/users/{$user->id}")->assertOk()->assertJsonPath('data.email', $user->email);
        $this->getJson('/api/v1/users/999999')->assertNotFound();
    }

    public function test_administrator_updates_a_user_without_touching_the_password(): void
    {
        $user = User::factory()->create(['password' => 'old-password']);
        $user->createToken('web');
        $this->actingAsToken(User::factory()->admin()->create());

        $this->patchJson("/api/v1/users/{$user->id}", ['name' => 'New Name', 'email' => 'Renamed@Example.com', 'password' => null])
            ->assertOk()
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.email', 'renamed@example.com');

        $user->refresh();
        $this->assertTrue(Hash::check('old-password', $user->password));
        $this->assertCount(1, $user->tokens);
    }

    public function test_updating_a_user_keeps_their_own_email_valid_but_rejects_a_taken_one(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAsToken(User::factory()->admin()->create());

        $this->patchJson("/api/v1/users/{$user->id}", ['email' => $user->email])->assertOk();
        $this->patchJson("/api/v1/users/{$user->id}", ['email' => $other->email])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_changing_a_password_signs_the_user_out(): void
    {
        $user = User::factory()->create();
        $user->createToken('web');
        $user->createToken('web');
        $this->actingAsToken(User::factory()->admin()->create());

        $this->patchJson("/api/v1/users/{$user->id}", ['password' => 'brand-new-password', 'password_confirmation' => 'brand-new-password'])
            ->assertOk();

        $user->refresh();
        $this->assertTrue(Hash::check('brand-new-password', $user->password));
        $this->assertCount(0, $user->tokens);
    }

    public function test_administrator_changing_their_own_password_keeps_the_current_session(): void
    {
        $admin = User::factory()->admin()->create();
        $admin->createToken('other-device');
        $this->actingAsToken($admin);

        $this->patchJson("/api/v1/users/{$admin->id}", ['password' => 'brand-new-password', 'password_confirmation' => 'brand-new-password'])
            ->assertOk();

        $this->assertCount(1, $admin->fresh()->tokens);
        $this->getJson('/api/v1/auth/me')->assertOk();
    }

    public function test_administrator_cannot_remove_their_own_rights(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAsToken($admin);

        $this->patchJson("/api/v1/users/{$admin->id}", ['is_admin' => false])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['is_admin']);

        $this->assertTrue($admin->fresh()->is_admin);
    }

    public function test_administrator_deletes_a_user_and_their_sessions(): void
    {
        $user = User::factory()->create();
        $user->createToken('web');
        $admin = User::factory()->admin()->create();
        $this->actingAsToken($admin);

        $this->deleteJson("/api/v1/users/{$user->id}")->assertNoContent();

        $this->assertModelMissing($user);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $user->id]);
        $this->assertCount(1, $admin->fresh()->tokens);
    }

    public function test_administrator_cannot_delete_their_own_account(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAsToken($admin);

        $this->deleteJson("/api/v1/users/{$admin->id}")->assertForbidden();

        $this->assertModelExists($admin);
    }

    public function test_dashboard_counts_follow_users_created_and_deleted_by_an_administrator(): void
    {
        $this->actingAsToken(User::factory()->admin()->create());

        $this->getJson('/api/v1/dashboard')->assertJsonPath('data.users_total', 1);

        $created = $this->postJson('/api/v1/users', $this->validPayload())->assertCreated();
        $this->getJson('/api/v1/dashboard')->assertJsonPath('data.users_total', 2);

        $this->deleteJson('/api/v1/users/'.$created->json('data.id'))->assertNoContent();
        $this->getJson('/api/v1/dashboard')->assertJsonPath('data.users_total', 1);
    }

    /**
     * Sign in with a real token, as the React app does.
     */
    private function actingAsToken(User $user): void
    {
        $this->withToken($user->createToken('web')->plainTextToken);
    }

    /**
     * @return array{name: string, email: string, password: string, password_confirmation: string}
     */
    private function validPayload(): array
    {
        return [
            'name' => 'Ali Valiyev',
            'email' => 'ali@example.com',
            'password' => 'secret-password',
            'password_confirmation' => 'secret-password',
        ];
    }
}
