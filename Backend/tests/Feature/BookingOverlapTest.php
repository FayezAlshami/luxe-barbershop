<?php

namespace Tests\Feature;

use Database\Seeders\BranchSeeder;
use Database\Seeders\ServiceSeeder;
use Database\Seeders\TenantSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingOverlapTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['barber.max_bookings_per_slot' => 1]);
        $this->seed([
            TenantSeeder::class,
            BranchSeeder::class,
            ServiceSeeder::class,
        ]);
    }

    public function test_concurrent_bookings_same_slot_one_succeeds_one_conflicts(): void
    {
        $serviceId = ServiceSeeder::SLUG_TO_ID['classic-haircut'];
        $date = now()->next('Monday')->addWeek()->toDateString();
        $payload = [
            'service_id' => $serviceId,
            'booking_date' => $date,
            'time_slot' => '10:00',
        ];

        $first = $this->postJson('/public/bookings', $payload);
        $first->assertOk();

        $second = $this->postJson('/public/bookings', $payload);
        $second->assertStatus(409);
    }
}
