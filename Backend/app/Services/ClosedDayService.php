<?php

namespace App\Services;

use App\Models\ClosedDay;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class ClosedDayService
{
    public function isClosed(Carbon $date): bool
    {
        return ClosedDay::where('closed_date', $date->toDateString())->exists();
    }

    public function ensureNotClosed(Carbon $date): void
    {
        if ($this->isClosed($date)) {
            abort(400, 'Selected date is closed');
        }
    }

    public function listBetween(?Carbon $from, ?Carbon $to): Collection
    {
        $query = ClosedDay::query()->orderBy('closed_date');
        if ($from) {
            $query->where('closed_date', '>=', $from->toDateString());
        }
        if ($to) {
            $query->where('closed_date', '<=', $to->toDateString());
        }

        return $query->get();
    }

    public function publicDates(Carbon $from, int $days): array
    {
        $to = $from->copy()->addDays($days - 1);
        return $this->listBetween($from, $to)
            ->pluck('closed_date')
            ->map(fn ($d) => Carbon::parse($d)->toDateString())
            ->values()
            ->all();
    }
}
