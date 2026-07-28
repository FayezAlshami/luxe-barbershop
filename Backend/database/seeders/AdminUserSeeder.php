<?php

namespace Database\Seeders;

use App\Models\AdminUser;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('Kx9mP2vL8qR4nW7jT5hB3cF6dY1sA0uE');
        $now = now('UTC');

        AdminUser::updateOrCreate(
            ['username' => 'admin'],
            [
                'password_hash' => $password,
                'role' => AdminUser::ROLE_ADMIN,
                'created_at' => $now,
            ],
        );

        foreach (['maarssen', 'dordrecht', 'breukelen'] as $branch) {
            AdminUser::updateOrCreate(
                ['username' => "staff_{$branch}"],
                [
                    'password_hash' => $password,
                    'role' => AdminUser::ROLE_STAFF,
                    'created_at' => $now,
                ],
            );
        }
    }
}
