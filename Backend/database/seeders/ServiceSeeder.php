<?php

namespace Database\Seeders;

use App\Models\Service;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ServiceSeeder extends Seeder
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public static function catalog(): array
    {
        return [
            [
                'slug' => 'classic-haircut',
                'category' => 'haircuts',
                'name' => 'Classic Haircut',
                'description' => 'A timeless cut tailored to your face shape and style.',
                'price' => 30,
                'duration' => 30,
                'popular' => false,
                'sort_order' => 1,
                'image_url' => 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=800&q=80',
            ],
            [
                'slug' => 'fade-style',
                'category' => 'haircuts',
                'name' => 'Fade & Style',
                'description' => 'Precision fade with expert styling using premium products.',
                'price' => 35,
                'duration' => 45,
                'popular' => true,
                'sort_order' => 2,
                'image_url' => 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&q=80',
            ],
            [
                'slug' => 'kids-haircut',
                'category' => 'haircuts',
                'name' => 'Kids Haircut',
                'description' => 'Gentle and fun haircuts for boys up to 12 years old.',
                'price' => 20,
                'duration' => 25,
                'popular' => false,
                'sort_order' => 3,
                'image_url' => 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800&q=80',
            ],
            [
                'slug' => 'beard-trim',
                'category' => 'beard',
                'name' => 'Beard Trim',
                'description' => 'Shape and define your beard with precision.',
                'price' => 20,
                'duration' => 20,
                'popular' => false,
                'sort_order' => 4,
                'image_url' => 'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=800&q=80',
            ],
            [
                'slug' => 'hot-towel-shave',
                'category' => 'beard',
                'name' => 'Hot Towel Shave',
                'description' => 'A luxurious straight-razor shave with hot towel treatment.',
                'price' => 25,
                'duration' => 30,
                'popular' => false,
                'sort_order' => 5,
                'image_url' => 'https://images.unsplash.com/photo-1453396450673-3fe83d2db2c4?w=800&q=80',
            ],
            [
                'slug' => 'hair-beard-combo',
                'category' => 'packages',
                'name' => 'Hair & Beard Combo',
                'description' => 'Complete grooming: haircut + beard trim in one session.',
                'price' => 45,
                'duration' => 60,
                'popular' => true,
                'sort_order' => 6,
                'image_url' => 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&q=80',
            ],
            [
                'slug' => 'luxury-package',
                'category' => 'packages',
                'name' => 'Luxury Package',
                'description' => 'The ultimate experience: haircut, beard, hot towel & scalp massage.',
                'price' => 65,
                'duration' => 90,
                'popular' => false,
                'sort_order' => 7,
                'image_url' => 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&q=80',
            ],
            [
                'slug' => 'scalp-treatment',
                'category' => 'packages',
                'name' => 'Scalp Treatment',
                'description' => 'Nourishing scalp treatment with premium oils and massage.',
                'price' => 40,
                'duration' => 45,
                'popular' => false,
                'sort_order' => 8,
                'image_url' => 'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=800&q=80',
            ],
        ];
    }

    /** @var array<string, string> */
    public const SLUG_TO_ID = [
        'classic-haircut' => '10000000-0000-4000-8000-000000000001',
        'fade-style' => '10000000-0000-4000-8000-000000000002',
        'kids-haircut' => '10000000-0000-4000-8000-000000000003',
        'beard-trim' => '10000000-0000-4000-8000-000000000004',
        'hot-towel-shave' => '10000000-0000-4000-8000-000000000005',
        'hair-beard-combo' => '10000000-0000-4000-8000-000000000006',
        'luxury-package' => '10000000-0000-4000-8000-000000000007',
        'scalp-treatment' => '10000000-0000-4000-8000-000000000008',
    ];

    public function run(): void
    {
        $tenantId = TenantSeeder::TENANT_ID;

        foreach (self::catalog() as $row) {
            Service::updateOrCreate(
                ['tenant_id' => $tenantId, 'slug' => $row['slug']],
                [
                    'id' => self::SLUG_TO_ID[$row['slug']],
                    'category' => $row['category'],
                    'name' => $row['name'],
                    'description' => $row['description'],
                    'price' => $row['price'],
                    'currency' => '€',
                    'duration' => $row['duration'],
                    'image_url' => $row['image_url'],
                    'popular' => $row['popular'],
                    'sort_order' => $row['sort_order'],
                    'is_active' => true,
                ],
            );
        }
    }
}
