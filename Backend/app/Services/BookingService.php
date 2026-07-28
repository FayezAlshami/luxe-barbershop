<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\AppointmentService;
use App\Models\Service;
use App\Support\ContentCacheInvalidator;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingService
{
    private const CONFIRMATION_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    public function __construct(
        private readonly TenantContext $tenant,
        private readonly BranchService $branches,
        private readonly BookingAvailabilityService $availability,
    ) {}

    public function serviceDurationMinutes(string $primaryId, array $extraIds = []): int
    {
        $ids = $this->resolveServiceIds($primaryId, $extraIds);
        $total = Service::where('tenant_id', $this->tenant->id())
            ->whereIn('id', $ids)
            ->where('is_active', true)
            ->sum('duration');

        return $total > 0 ? (int) $total : 30;
    }

    public function availabilityForRange(?Carbon $from, int $days, int $duration): array
    {
        $start = ($from ?? Carbon::today())->copy();
        $days = min(max($days, 1), 60);
        $result = [];

        for ($i = 0; $i < $days; $i++) {
            $date = $start->copy()->addDays($i);
            $result[$date->toDateString()] = $this->availability->slotAvailabilityMap($date, $duration);
        }

        return $result;
    }

    public function nearestAvailable(string $primaryId, array $extraIds, ?Carbon $from, int $duration): ?array
    {
        $start = ($from ?? Carbon::tomorrow())->copy();
        $duration = $this->serviceDurationMinutes($primaryId, $extraIds);

        for ($i = 0; $i < 42; $i++) {
            $date = $start->copy()->addDays($i);
            if ($this->availability->isClosed($date)) {
                continue;
            }

            $map = $this->availability->slotAvailabilityMap($date, $duration);
            foreach ($map as $slot => $available) {
                if ($available) {
                    return ['booking_date' => $date->toDateString(), 'time_slot' => $slot];
                }
            }
        }

        return null;
    }

    public function createWebBooking(string $primaryId, array $extraIds, Carbon $date, string $timeSlot): Appointment
    {
        $extraIds = array_values(array_filter($extraIds, fn ($id) => $id !== $primaryId));
        $serviceIds = $this->resolveServiceIds($primaryId, $extraIds);
        $services = $this->loadActiveServices($serviceIds, $primaryId);

        if (! preg_match('/^\d{2}:\d{2}$/', $timeSlot)) {
            abort(422, 'Invalid time slot format');
        }

        $this->availability->ensureNotClosed($date);
        $duration = $this->serviceDurationMinutes($primaryId, $extraIds);

        if (! $this->availability->isValidSlot($date, $timeSlot, $duration)) {
            abort(400, 'Time slot is not available');
        }

        $startsAt = $this->availability->slotDateTime($date, $timeSlot);
        $endsAt = $startsAt->copy()->addMinutes($duration);
        $branch = $this->branches->getBookingBranch();

        $appointment = DB::transaction(function () use ($services, $serviceIds, $startsAt, $endsAt, $branch) {
            $this->availability->assertSlotAvailable($startsAt);

            $appointment = Appointment::create([
                'id' => (string) Str::uuid(),
                'tenant_id' => $this->tenant->id(),
                'branch_id' => $branch->id,
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'confirmation_code' => $this->generateConfirmationCode(),
                'source' => Appointment::SOURCE_WEB,
                'status' => Appointment::STATUS_CONFIRMED,
                'created_at' => now('UTC'),
            ]);

            foreach (array_values($serviceIds) as $index => $serviceId) {
                $service = $services[$serviceId];
                AppointmentService::create([
                    'id' => (string) Str::uuid(),
                    'appointment_id' => $appointment->id,
                    'service_id' => $service->id,
                    'name' => $service->name,
                    'price' => $service->price,
                    'duration' => $service->duration,
                    'sort_order' => $index,
                ]);
            }

            return $appointment->load('appointmentServices');
        });

        ContentCacheInvalidator::bookingChanged();

        return $appointment;
    }

    public function cancelAppointment(string $id): Appointment
    {
        $appointment = Appointment::where('tenant_id', $this->tenant->id())->findOrFail($id);

        if ($appointment->status === Appointment::STATUS_CANCELLED) {
            return $appointment;
        }

        if ($appointment->status !== Appointment::STATUS_CONFIRMED) {
            abort(400, 'Only confirmed appointments can be cancelled');
        }

        $appointment->status = Appointment::STATUS_CANCELLED;
        $appointment->save();
        ContentCacheInvalidator::bookingChanged();

        return $appointment->load('appointmentServices');
    }

    public function listAppointments(array $filters): array
    {
        $query = Appointment::query()
            ->where('tenant_id', $this->tenant->id())
            ->with('appointmentServices')
            ->orderByDesc('created_at');

        if (! empty($filters['booking_date'])) {
            $query->whereDate('starts_at', $filters['booking_date']);
        }
        if (! empty($filters['date_from'])) {
            $query->whereDate('starts_at', '>=', $filters['date_from']);
        }
        if (! empty($filters['date_to'])) {
            $query->whereDate('starts_at', '<=', $filters['date_to']);
        }
        if (! empty($filters['since'])) {
            $query->where('created_at', '>=', $filters['since']);
        }
        if (! empty($filters['code'])) {
            $query->where('confirmation_code', 'like', '%'.$filters['code'].'%');
        }

        $total = (clone $query)->count();
        $confirmed = (clone $query)->where('status', Appointment::STATUS_CONFIRMED)->count();
        $cancelled = (clone $query)->where('status', Appointment::STATUS_CANCELLED)->count();

        $items = $query->offset($filters['offset'] ?? 0)
            ->limit($filters['limit'] ?? 25)
            ->get();

        return compact('items', 'total', 'confirmed', 'cancelled');
    }

    public function countSince(Carbon $since): int
    {
        return Appointment::where('tenant_id', $this->tenant->id())
            ->where('created_at', '>=', $since)
            ->count();
    }

    /**
     * @return list<string>
     */
    private function resolveServiceIds(string $primaryId, array $extraIds): array
    {
        $primary = $this->resolveService($primaryId);
        $ids = [$primary->id];

        foreach ($extraIds as $extraId) {
            if ($extraId === $primaryId) {
                continue;
            }
            $ids[] = $this->resolveService($extraId)->id;
        }

        return array_values(array_unique($ids));
    }

    /**
     * @param  list<string>  $serviceIds
     * @return array<string, Service>
     */
    private function loadActiveServices(array $serviceIds, string $primaryId): array
    {
        $services = Service::where('tenant_id', $this->tenant->id())
            ->whereIn('id', $serviceIds)
            ->where('is_active', true)
            ->get()
            ->keyBy('id');

        $primary = $this->resolveService($primaryId);
        if (! $services->has($primary->id)) {
            abort(404, 'Service not found or inactive');
        }

        foreach ($serviceIds as $id) {
            if (! $services->has($id)) {
                abort(400, "Service {$id} not found or inactive");
            }
        }

        return $services->all();
    }

    private function resolveService(string $idOrSlug): Service
    {
        $query = Service::where('tenant_id', $this->tenant->id())->where('is_active', true);

        if (Str::isUuid($idOrSlug)) {
            $service = $query->where('id', $idOrSlug)->first();
        } else {
            $service = $query->where('slug', $idOrSlug)->first();
        }

        if ($service === null) {
            abort(404, 'Service not found or inactive');
        }

        return $service;
    }

    private function generateConfirmationCode(): string
    {
        $chars = self::CONFIRMATION_CHARS;
        $code = 'LUXE-';
        for ($i = 0; $i < 12; $i++) {
            $code .= $chars[random_int(0, strlen($chars) - 1)];
        }

        return $code;
    }
}
