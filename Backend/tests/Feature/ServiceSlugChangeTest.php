<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\AppointmentService;
use App\Models\Service;
use Database\Seeders\BranchSeeder;
use Database\Seeders\ServiceSeeder;
use Database\Seeders\TenantSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ServiceSlugChangeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([
            TenantSeeder::class,
            BranchSeeder::class,
            ServiceSeeder::class,
        ]);
    }

    public function test_changing_slug_preserves_appointment_snapshot(): void
    {
        $service = Service::where('slug', 'classic-haircut')->firstOrFail();
        $startsAt = now()->addDays(2)->setTime(11, 0);

        $appointment = Appointment::create([
            'id' => '20000000-0000-4000-8000-000000000001',
            'tenant_id' => TenantSeeder::TENANT_ID,
            'branch_id' => BranchSeeder::BRANCH_IDS['maarssen'],
            'starts_at' => $startsAt,
            'ends_at' => $startsAt->copy()->addMinutes(30),
            'confirmation_code' => 'LUXE-TESTCODE01',
            'source' => Appointment::SOURCE_WEB,
            'status' => Appointment::STATUS_CONFIRMED,
            'created_at' => now('UTC'),
        ]);

        AppointmentService::create([
            'id' => '20000000-0000-4000-8000-000000000002',
            'appointment_id' => $appointment->id,
            'service_id' => $service->id,
            'name' => $service->name,
            'price' => $service->price,
            'duration' => $service->duration,
            'sort_order' => 0,
        ]);

        $service->update(['slug' => 'classic-cut-renamed']);

        $appointment->load('appointmentServices');
        $this->assertSame('Classic Haircut', $appointment->appointmentServices->first()->name);
        $this->assertSame($service->id, $appointment->appointmentServices->first()->service_id);
    }
}
