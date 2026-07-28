<?php

namespace Database\Seeders;

use App\Models\SocialAccount;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class SocialAccountSeeder extends Seeder
{
    public function run(): void
    {
        $tenantId = TenantSeeder::TENANT_ID;

        $branchSocial = [
            'maarssen' => [
                ['platform' => 'instagram', 'url' => 'https://www.instagram.com/barbershopmaarssen', 'username' => 'barbershopmaarssen'],
                ['platform' => 'facebook', 'url' => 'https://www.facebook.com/share/17T9Wk4asc/', 'username' => ''],
            ],
            'dordrecht' => [
                ['platform' => 'instagram', 'url' => 'https://www.instagram.com/barbershopdordrecht1', 'username' => 'barbershopdordrecht1'],
                ['platform' => 'facebook', 'url' => 'https://www.facebook.com/share/176WMiLh4d/', 'username' => ''],
            ],
            'breukelen' => [
                ['platform' => 'instagram', 'url' => 'https://www.instagram.com/breukelenbarbershop', 'username' => 'breukelenbarbershop'],
                ['platform' => 'facebook', 'url' => 'https://www.facebook.com/p/barbershop-breukelen-61565409326347/', 'username' => ''],
            ],
        ];

        $sort = 0;
        foreach ($branchSocial as $slug => $accounts) {
            $branchId = BranchSeeder::BRANCH_IDS[$slug];
            foreach ($accounts as $account) {
                SocialAccount::updateOrCreate(
                    [
                        'tenant_id' => $tenantId,
                        'branch_id' => $branchId,
                        'platform' => $account['platform'],
                    ],
                    [
                        'id' => (string) Str::uuid(),
                        'url' => $account['url'],
                        'username' => $account['username'],
                        'label' => ucfirst($account['platform']),
                        'sort_order' => $sort++,
                        'is_active' => true,
                        'created_at' => now('UTC'),
                    ],
                );
            }
        }

        SocialAccount::updateOrCreate(
            [
                'tenant_id' => $tenantId,
                'branch_id' => null,
                'platform' => 'tiktok',
            ],
            [
                'id' => '00000000-0000-4000-8000-000000000201',
                'url' => 'https://www.tiktok.com/@luxebshop',
                'username' => 'luxebshop',
                'label' => 'TikTok',
                'sort_order' => $sort,
                'is_active' => true,
                'created_at' => now('UTC'),
            ],
        );
    }
}
