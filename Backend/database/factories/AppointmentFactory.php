<?php

namespace Database\Factories;

use App\Models\Appointment;
use App\Models\AppointmentService;
use App\Models\Service;
use Carbon\Carbon;
use Database\Seeders\BranchSeeder;
use Database\Seeders\TenantSeeder;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Appointment>
 */
class AppointmentFactory extends Factory
{
    protected $model = Appointment::class;

    private const CONFIRMATION_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    public function definition(): array
    {
        $service = Service::query()->inRandomOrder()->first();

        if (! $service) {
            throw new \RuntimeException('ServiceSeeder must run before AppointmentFactory.');
        }

        $bookingDate = fake()->dateTimeBetween('-30 days', '+21 days');

        return $this->buildForService($service, Carbon::instance($bookingDate));
    }

    public function forService(Service $service, ?Carbon $bookingDate = null): static
    {
        return $this->state(fn () => $this->buildForService(
            $service,
            $bookingDate ?? Carbon::instance(fake()->dateTimeBetween('-30 days', '+21 days')),
        ));
    }

    public function confirmed(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Appointment::STATUS_CONFIRMED,
        ]);
    }

    public function cancelled(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Appointment::STATUS_CANCELLED,
        ]);
    }

    private function buildForService(Service $service, Carbon $bookingDate): array
    {
        $slots = ['09:00', '09:30', '10:00', '10:30', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
        $timeSlot = fake()->randomElement($slots);
        $startsAt = Carbon::parse($bookingDate->toDateString().' '.$timeSlot);
        $endsAt = $startsAt->copy()->addMinutes($service->duration);
        $instanceSlug = config('barber.instance_branch_id', 'maarssen');

        return [
            'id' => (string) Str::uuid(),
            'tenant_id' => TenantSeeder::TENANT_ID,
            'branch_id' => BranchSeeder::BRANCH_IDS[$instanceSlug],
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'confirmation_code' => $this->confirmationCode(),
            'source' => Appointment::SOURCE_MANUAL,
            'status' => fake()->randomElement([
                Appointment::STATUS_CONFIRMED,
                Appointment::STATUS_CONFIRMED,
                Appointment::STATUS_CONFIRMED,
                Appointment::STATUS_CANCELLED,
            ]),
            'created_at' => fake()->dateTimeBetween('-45 days', 'now'),
        ];
    }

    private function confirmationCode(): string
    {
        $code = 'LUXE-';
        for ($i = 0; $i < 12; $i++) {
            $code .= self::CONFIRMATION_CHARS[random_int(0, strlen(self::CONFIRMATION_CHARS) - 1)];
        }

        return $code;
    }
}
