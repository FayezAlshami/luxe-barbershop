<?php

namespace App\Console\Commands;

use App\Models\AdminUser;
use App\Models\SiteSetting;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class ProvisionBranchUsers extends Command
{
    protected $signature = 'branch:provision-users {--branch=maarssen} {--admin-password=} {--staff-password=}';

    protected $description = 'Provision admin and staff users for a branch instance';

    public function handle(): int
    {
        $branch = $this->option('branch');
        $adminPass = $this->option('admin-password') ?: 'Kx9mP2vL8qR4nW7jT5hB3cF6dY1sA0uE';
        $staffPass = $this->option('staff-password') ?: 'Kx9mP2vL8qR4nW7jT5hB3cF6dY1sA0uE';

        AdminUser::updateOrCreate(
            ['username' => 'admin'],
            ['password_hash' => Hash::make($adminPass), 'role' => AdminUser::ROLE_ADMIN, 'created_at' => now('UTC')]
        );

        AdminUser::updateOrCreate(
            ['username' => "staff_{$branch}"],
            ['password_hash' => Hash::make($staffPass), 'role' => AdminUser::ROLE_STAFF, 'created_at' => now('UTC')]
        );

        $this->info("Provisioned admin and staff_{$branch} users.");

        return self::SUCCESS;
    }
}
