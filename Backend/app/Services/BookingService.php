<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Service;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingService
{
    private const CONFIRMATION_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    private const MAX_RETRIES = 8;

    public function __construct(
        private readonly BranchScheduleService $schedule,
        private readonly ClosedDayService $closedDays,
    ) {}

    public function serviceDurationMinutes(string $primaryId, array $extraIds = []): int
    {
        $ids = array_values(array_unique(array_merge([$primaryId], $extraIds)));
        $total = Service::whereIn('id', $ids)->where('is_active', true)->sum('duration');

        return $total > 0 ? (int) $total : 30;
    }

    public function availabilityForRange(?Carbon $from, int $days, int $duration): array
    {
        $start = ($from ?? Carbon::today())->copy();
        $days = min(max($days, 1), 60);
        $result = [];

        for ($i = 0; $i < $days; $i++) {
            $date = $start->copy()->addDays($i);
            $result[$date->toDateString()] = $this->slotAvailabilityMap($date, $duration);
        }

        return $result;
    }

    public function slotAvailabilityMap(Carbon $date, int $duration): array
    {
        if ($this->closedDays->isClosed($date)) {
            return [];
        }

        $slots = $this->schedule->slotsForDay($date, $duration);
        if (empty($slots)) {
            return [];
        }

        $occupancy = DB::table('slot_occupancy')
            ->where('booking_date', $date->toDateString())
            ->pluck('count', 'time_slot');

        $max = config('barber.max_bookings_per_slot', 3);
        $map = [];
        foreach ($slots as $slot) {
            $count = (int) ($occupancy[$slot] ?? 0);
            $map[$slot] = $count < $max;
        }

        return $map;
    }

    public function nearestAvailable(string $primaryId, array $extraIds, ?Carbon $from, int $duration): ?array
    {
        $start = ($from ?? Carbon::tomorrow())->copy();
        $duration = $this->serviceDurationMinutes($primaryId, $extraIds);

        for ($i = 0; $i < 42; $i++) {
            $date = $start->copy()->addDays($i);
            if ($this->closedDays->isClosed($date)) {
                continue;
            }
            $map = $this->slotAvailabilityMap($date, $duration);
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
        $serviceIds = array_values(array_unique(array_merge([$primaryId], $extraIds)));
        $services = Service::whereIn('id', $serviceIds)->where('is_active', true)->get()->keyBy('id');

        if (! $services->has($primaryId)) {
            abort(404, 'Service not found or inactive');
        }

        foreach ($serviceIds as $id) {
            if (! $services->has($id)) {
                abort(400, "Service {$id} not found or inactive");
            }
        }

        if (! preg_match('/^\d{2}:\d{2}$/', $timeSlot)) {
            abort(422, 'Invalid time slot format');
        }

        $this->closedDays->ensureNotClosed($date);
        $duration = $this->serviceDurationMinutes($primaryId, $extraIds);

        if (! $this->schedule->isValidSlot($date, $timeSlot, $duration)) {
            abort(400, 'Time slot is not available');
        }

        return DB::transaction(function () use ($primaryId, $serviceIds, $services, $date, $timeSlot) {
            $this->reserveSlot($date, $timeSlot);

            $ordered = collect($serviceIds)->map(fn ($id) => $services[$id]);
            $snapshot = $ordered->map(fn (Service $s) => [
                'id' => $s->id,
                'name' => $s->name_json,
                'price' => (float) $s->price,
                'duration' => $s->duration,
            ])->values()->all();

            $primary = $services[$primaryId];

            return Appointment::create([
                'id' => (string) Str::uuid(),
                'service_id' => $primaryId,
                'service_name_json' => $primary->name_json,
                'services_snapshot_json' => $snapshot,
                'booking_date' => $date->toDateString(),
                'time_slot' => $timeSlot,
                'confirmation_code' => $this->generateConfirmationCode(),
                'source' => Appointment::SOURCE_WEB,
                'status' => Appointment::STATUS_CONFIRMED,
                'created_at' => now()->utc(),
            ]);
        });
    }

    public function cancelAppointment(string $id): Appointment
    {
        $appointment = Appointment::findOrFail($id);

        if ($appointment->status === Appointment::STATUS_CANCELLED) {
            return $appointment;
        }

        if ($appointment->status !== Appointment::STATUS_CONFIRMED) {
            abort(400, 'Only confirmed appointments can be cancelled');
        }

        return DB::transaction(function () use ($appointment) {
            if ($appointment->source === Appointment::SOURCE_WEB) {
                $this->releaseSlot(
                    Carbon::parse($appointment->booking_date),
                    $appointment->time_slot
                );
            }
            $appointment->status = Appointment::STATUS_CANCELLED;
            $appointment->save();

            return $appointment;
        });
    }

    public function listAppointments(array $filters): array
    {
        $query = Appointment::query()->orderByDesc('created_at');

        if (! empty($filters['booking_date'])) {
            $query->where('booking_date', $filters['booking_date']);
        }
        if (! empty($filters['date_from'])) {
            $query->where('booking_date', '>=', $filters['date_from']);
        }
        if (! empty($filters['date_to'])) {
            $query->where('booking_date', '<=', $filters['date_to']);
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
        return Appointment::where('created_at', '>=', $since)->count();
    }

    private function reserveSlot(Carbon $date, string $timeSlot): void
    {
        $max = config('barber.max_bookings_per_slot', 3);
        $dateStr = $date->toDateString();

        for ($attempt = 0; $attempt < self::MAX_RETRIES; $attempt++) {
            $row = DB::table('slot_occupancy')
                ->where('booking_date', $dateStr)
                ->where('time_slot', $timeSlot)
                ->lockForUpdate()
                ->first();

            $count = $row ? (int) $row->count : 0;
            if ($count >= $max) {
                abort(409, 'Time slot is fully booked');
            }

            if ($row) {
                DB::table('slot_occupancy')
                    ->where('booking_date', $dateStr)
                    ->where('time_slot', $timeSlot)
                    ->update(['count' => $count + 1]);
            } else {
                DB::table('slot_occupancy')->insert([
                    'booking_date' => $dateStr,
                    'time_slot' => $timeSlot,
                    'count' => 1,
                ]);
            }

            return;
        }

        abort(409, 'Could not reserve slot');
    }

    private function releaseSlot(Carbon $date, string $timeSlot): void
    {
        $dateStr = $date->toDateString();
        $row = DB::table('slot_occupancy')
            ->where('booking_date', $dateStr)
            ->where('time_slot', $timeSlot)
            ->lockForUpdate()
            ->first();

        if (! $row) {
            return;
        }

        $count = max(0, (int) $row->count - 1);
        if ($count === 0) {
            DB::table('slot_occupancy')
                ->where('booking_date', $dateStr)
                ->where('time_slot', $timeSlot)
                ->delete();
        } else {
            DB::table('slot_occupancy')
                ->where('booking_date', $dateStr)
                ->where('time_slot', $timeSlot)
                ->update(['count' => $count]);
        }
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
