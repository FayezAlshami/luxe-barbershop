<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\BranchOperatingHour;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BranchSeeder extends Seeder
{
    public const BRANCH_IDS = [
        'maarssen' => '00000000-0000-4000-8000-000000000101',
        'dordrecht' => '00000000-0000-4000-8000-000000000102',
        'breukelen' => '00000000-0000-4000-8000-000000000103',
    ];

    private const SCHEDULES = [
        'maarssen' => [
            0 => ['opens_at' => '12:00', 'closes_at' => '19:00', 'is_closed' => false],
            1 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            2 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            3 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            4 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            5 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            6 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
        ],
        'dordrecht' => [
            0 => ['opens_at' => '10:00', 'closes_at' => '19:00', 'is_closed' => false],
            1 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            2 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            3 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            4 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            5 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            6 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
        ],
        'breukelen' => [
            0 => ['opens_at' => null, 'closes_at' => null, 'is_closed' => true],
            1 => ['opens_at' => '12:00', 'closes_at' => '19:00', 'is_closed' => false],
            2 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            3 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            4 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            5 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
            6 => ['opens_at' => '09:00', 'closes_at' => '19:00', 'is_closed' => false],
        ],
    ];

    public function run(): void
    {
        $tenantId = TenantSeeder::TENANT_ID;
        $instanceSlug = config('barber.instance_branch_id', 'maarssen');

        $branches = [
            'maarssen' => [
                'name' => 'Maarssen',
                'address' => 'Kaatsbaan 13',
                'city' => 'Maarssen, 3601 EA',
                'map_url' => 'https://www.google.com/maps/search/?api=1&query=Kaatsbaan%2013%2C%203601%20EA%20Maarssen',
                'hero_image_path' => 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&q=80',
                'phone_1' => '+31624151022',
                'sort_order' => 1,
            ],
            'dordrecht' => [
                'name' => 'Dordrecht',
                'address' => 'Admiraalsplein 11',
                'city' => 'Dordrecht, 3317 BA',
                'map_url' => 'https://www.google.com/maps/search/?api=1&query=Admiraalsplein%2011%2C%203317%20BA%20Dordrecht',
                'hero_image_path' => '/branches/dordrechtPhoto.jpeg',
                'phone_1' => '+31624151022',
                'sort_order' => 2,
            ],
            'breukelen' => [
                'name' => 'Breukelen',
                'address' => 'Straatweg 88',
                'city' => 'Breukelen, 3621 BS',
                'map_url' => 'https://www.google.com/maps/search/?api=1&query=Straatweg%2088%2C%203621%20BS%20Breukelen',
                'hero_image_path' => '/branches/breukelenPhoto.jpeg',
                'phone_1' => '+31624151022',
                'sort_order' => 3,
            ],
        ];

        foreach ($branches as $slug => $data) {
            $branch = Branch::updateOrCreate(
                ['tenant_id' => $tenantId, 'slug' => $slug],
                [
                    'id' => self::BRANCH_IDS[$slug],
                    'name' => $data['name'],
                    'address' => $data['address'],
                    'city' => $data['city'],
                    'map_url' => $data['map_url'],
                    'hero_image_path' => $data['hero_image_path'],
                    'phone_1' => $data['phone_1'],
                    'phone_1_type' => 'mobile',
                    'phone_2' => '',
                    'phone_2_type' => 'landline',
                    'whatsapp_slot' => 1,
                    'footer_primary_slot' => 1,
                    'is_booking_enabled' => $slug === $instanceSlug,
                    'is_active' => true,
                    'sort_order' => $data['sort_order'],
                    'created_at' => now('UTC'),
                ],
            );

            foreach (self::SCHEDULES[$slug] as $day => $hours) {
                BranchOperatingHour::updateOrCreate(
                    ['branch_id' => $branch->id, 'day_of_week' => $day],
                    [
                        'opens_at' => $hours['is_closed'] ? null : $hours['opens_at'].':00',
                        'closes_at' => $hours['is_closed'] ? null : $hours['closes_at'].':00',
                        'is_closed' => $hours['is_closed'],
                    ],
                );
            }
        }
    }
}
