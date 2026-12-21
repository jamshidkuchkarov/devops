<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class LoadTestSeeder extends Seeder
{
    private const int Users = 500_000;

    private const int Tokens = 200_000;

    private const int ChunkSize = 5_000;

    /**
     * Fill the database with enough rows to make slow queries show up under load.
     *
     * Rows are inserted directly instead of through factories: Faker is a dev
     * dependency and is not installed in the production image, and half a
     * million model instances would take minutes to build.
     */
    public function run(): void
    {
        $firstUserId = $this->seedUsers();

        $this->seedTokens($firstUserId);
    }

    /**
     * Insert the users, spread over the past year, and return the id of the first one.
     */
    private function seedUsers(): int
    {
        $password = Hash::make('password');
        $batch = now()->format('YmdHis');
        $firstUserId = (int) DB::table('users')->max('id') + 1;

        for ($offset = 0; $offset < self::Users; $offset += self::ChunkSize) {
            $rows = [];

            for ($number = $offset; $number < min($offset + self::ChunkSize, self::Users); $number++) {
                $createdAt = now()->subSeconds(random_int(0, 365 * 86_400));

                $rows[] = [
                    'name' => "Load Test {$number}",
                    'email' => "load-{$batch}-{$number}@example.test",
                    'email_verified_at' => $createdAt,
                    'password' => $password,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];
            }

            DB::table('users')->insert($rows);
        }

        return $firstUserId;
    }

    /**
     * Insert API tokens that belong to random seeded users.
     */
    private function seedTokens(int $firstUserId): void
    {
        for ($offset = 0; $offset < self::Tokens; $offset += self::ChunkSize) {
            $rows = [];

            for ($number = $offset; $number < min($offset + self::ChunkSize, self::Tokens); $number++) {
                $createdAt = now()->subSeconds(random_int(0, 60 * 86_400));

                $rows[] = [
                    'tokenable_type' => 'App\\Models\\User',
                    'tokenable_id' => $firstUserId + random_int(0, self::Users - 1),
                    'name' => 'load-test',
                    'token' => hash('sha256', random_bytes(40)),
                    'abilities' => '["*"]',
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];
            }

            DB::table('personal_access_tokens')->insert($rows);
        }
    }
}
