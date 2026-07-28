<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\BranchClosedDay;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class BookingAvailabilityService
{
    public const SLOT_STEP_MINUTES = 30;

    public function __construct(
        private readonly BranchService $branches,
        private readonly BranchHoursService $hours,
    ) {}

    public function isClosed(Carbon $date): bool
    {
        $branch = $this->branches->getBookingBranch();

        return BranchClosedDay::where('branch_id', $branch->id)
            ->where('closed_date', $date->toDateString())
            ->exists();
    }

    public function ensureNotClosed(Carbon $date): void
    {
        if ($this->isClosed($date)) {
            abort(400, 'Selected date is closed');
        }
    }

    public function publicClosedDates(Carbon $from, int $days): array
    {
        $branch = $this->branches->getBookingBranch();
        $to = $from->copy()->addDays(max($days, 1) - 1);

        return BranchClosedDay::where('branch_id', $branch->id)
            ->whereBetween('closed_date', [$from->toDateString(), $to->toDateString()])
            ->orderBy('closed_date')
            ->pluck('closed_date')
            ->map(fn ($date) => Carbon::parse($date)->toDateString())
            ->values()
            ->all();
    }

    public function slotsForDay(Carbon $date, int $durationMinutes): array
    {
        if ($this->isClosed($date)) {
            return [];
        }

        $branch = $this->branches->getBookingBranch();
        $windows = $this->hours->windowsForDay($branch->id, $date);
        $slots = [];

        foreach ($windows as $window) {
            $open = Carbon::createFromFormat('H:i', $window['open']);
            $close = Carbon::createFromFormat('H:i', $window['close']);
            $cursor = $open->copy();

            while ($cursor->copy()->addMinutes($durationMinutes)->lte($close)) {
                $slots[] = $cursor->format('H:i');
                $cursor->addMinutes(self::SLOT_STEP_MINUTES);
            }
        }

        return $slots;
    }

    public function slotAvailabilityMap(Carbon $date, int $durationMinutes): array
    {
        $slots = $this->slotsForDay($date, $durationMinutes);
        if (empty($slots)) {
            return [];
        }

        $branch = $this->branches->getBookingBranch();
        $max = config('barber.max_bookings_per_slot', 3);
        $counts = $this->confirmedStartsAtCounts($branch->id, $date);

        $map = [];
        foreach ($slots as $slot) {
            $count = 0;
            foreach ($counts as $startsAt => $aggregate) {
                if (Carbon::parse($startsAt)->format('H:i') === $slot) {
                    $count = (int) $aggregate;
                    break;
                }
            }
            $map[$slot] = $count < $max;
        }

        return $map;
    }

    public function isValidSlot(Carbon $date, string $timeSlot, int $durationMinutes): bool
    {
        return in_array($timeSlot, $this->slotsForDay($date, $durationMinutes), true);
    }

    public function assertSlotAvailable(Carbon $startsAt): void
    {
        $branch = $this->branches->getBookingBranch();
        $max = config('barber.max_bookings_per_slot', 3);

        $count = Appointment::where('branch_id', $branch->id)
            ->where('status', Appointment::STATUS_CONFIRMED)
            ->where('starts_at', $startsAt)
            ->lockForUpdate()
            ->count();

        if ($count >= $max) {
            abort(409, 'Time slot is fully booked');
        }
    }

    public function slotDateTime(Carbon $date, string $timeSlot): Carbon
    {
        return Carbon::parse($date->toDateString().' '.$timeSlot);
    }

    private function confirmedStartsAtCounts(string $branchId, Carbon $date): array
    {
        return DB::table('appointments')
            ->select('starts_at', DB::raw('COUNT(*) as aggregate'))
            ->where('branch_id', $branchId)
            ->where('status', Appointment::STATUS_CONFIRMED)
            ->whereDate('starts_at', $date->toDateString())
            ->groupBy('starts_at')
            ->pluck('aggregate', 'starts_at')
            ->all();
    }
}
