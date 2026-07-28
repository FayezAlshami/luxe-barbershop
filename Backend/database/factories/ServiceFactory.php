<?php

namespace Database\Factories;

use App\Models\Service;
use Database\Seeders\TenantSeeder;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Service>
 */
class ServiceFactory extends Factory
{
    protected $model = Service::class;

    public function definition(): array
    {
        return [
            'id' => (string) Str::uuid(),
            'tenant_id' => TenantSeeder::TENANT_ID,
            'slug' => fake()->unique()->slug(2),
            'category' => fake()->randomElement(['haircuts', 'beard', 'packages']),
            'name' => fake()->words(3, true),
            'description' => fake()->sentence(),
            'price' => fake()->randomFloat(2, 15, 80),
            'currency' => '€',
            'duration' => fake()->randomElement([20, 25, 30, 45, 60, 90]),
            'image_url' => 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&q=80',
            'popular' => false,
            'sort_order' => fake()->numberBetween(0, 20),
            'is_active' => true,
        ];
    }
}
