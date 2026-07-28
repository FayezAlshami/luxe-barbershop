<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\AppointmentService;
use App\Models\Service;
use Illuminate\Database\Seeder;

class AppointmentSeeder extends Seeder
{
    public function run(): void
    {
        $services = Service::all();

        if ($services->isEmpty()) {
            return;
        }

        for ($i = 0; $i < 32; $i++) {
            $service = $services->random();
            $appointment = Appointment::factory()
                ->forService($service)
                ->create();

            AppointmentService::create([
                'id' => (string) \Illuminate\Support\Str::uuid(),
                'appointment_id' => $appointment->id,
                'service_id' => $service->id,
                'name' => $service->name,
                'price' => $service->price,
                'duration' => $service->duration,
                'sort_order' => 0,
            ]);
        }
    }
}
