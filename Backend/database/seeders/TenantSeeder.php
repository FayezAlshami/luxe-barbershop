<?php

namespace Database\Seeders;

use App\Models\Tenant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class TenantSeeder extends Seeder
{
    public const TENANT_ID = '00000000-0000-4000-8000-000000000001';

    public function run(): void
    {
        Tenant::updateOrCreate(
            ['slug' => 'luxe'],
            [
                'id' => self::TENANT_ID,
                'name' => 'LUXE Barbershop',
                'created_at' => now('UTC'),
            ],
        );
    }
}
