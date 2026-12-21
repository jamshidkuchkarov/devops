<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:make-admin {email : Email of an existing account} {--revoke : Take the rights away instead}')]
#[Description('Give an account administrator rights (the only way to create the first administrator)')]
class MakeAdmin extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $email = mb_strtolower(trim($this->argument('email')));
        $user = User::where('email', $email)->first();

        if ($user === null) {
            $this->components->error("No account with the email {$email}.");

            return self::FAILURE;
        }

        $user->is_admin = ! $this->option('revoke');
        $user->save();

        $this->components->info($user->is_admin
            ? "{$email} is now an administrator."
            : "{$email} is no longer an administrator.");

        return self::SUCCESS;
    }
}
