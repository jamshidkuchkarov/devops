<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Trigram indexes let PostgreSQL answer "name or email contains ..." without
     * reading the whole table. Other databases have no equivalent and are left
     * to scan, which is fine for the small data sets they are used with here.
     */
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement('CREATE EXTENSION IF NOT EXISTS pg_trgm');
        DB::statement('CREATE INDEX users_name_trgm_index ON users USING gin (name gin_trgm_ops)');
        DB::statement('CREATE INDEX users_email_trgm_index ON users USING gin (email gin_trgm_ops)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement('DROP INDEX IF EXISTS users_name_trgm_index');
        DB::statement('DROP INDEX IF EXISTS users_email_trgm_index');
    }
};
