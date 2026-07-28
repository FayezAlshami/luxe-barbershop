<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\BranchOperatingHour;
use App\Support\ContentCacheInvalidator;
use Carbon\Carbon;

class BranchHoursService
{
    private const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    public function __construct(
        private readonly TenantContext $tenant,
    ) {}

    public function getWeeklyHours(string $branchId): array
    {
        $this->assertBranch($branchId);

        $rows = BranchOperatingHour::where('branch_id', $branchId)
            ->orderBy('day_of_week')
            ->get()
            ->keyBy('day_of_week');

        $hours = [];
        for ($day = 0; $day <= 6; $day++) {
            $row = $rows->get($day);
            $hours[$day] = [
                'day_of_week' => $day,
                'opens_at' => $this->formatTime($row?->opens_at),
                'closes_at' => $this->formatTime($row?->closes_at),
                'is_closed' => $row ? (bool) $row->is_closed : ($day === 0),
            ];
        }

        return $hours;
    }

    public function setWeeklyHours(string $branchId, array $days): void
    {
        $this->assertBranch($branchId);

        foreach ($days as $day) {
            $dayOfWeek = (int) ($day['day_of_week'] ?? -1);
            if ($dayOfWeek < 0 || $dayOfWeek > 6) {
                abort(422, 'Invalid day_of_week');
            }

            $isClosed = (bool) ($day['is_closed'] ?? false);
            $opensAt = $isClosed ? null : $this->normalizeTime($day['opens_at'] ?? null);
            $closesAt = $isClosed ? null : $this->normalizeTime($day['closes_at'] ?? null);

            BranchOperatingHour::updateOrCreate(
                ['branch_id' => $branchId, 'day_of_week' => $dayOfWeek],
                [
                    'opens_at' => $opensAt,
                    'closes_at' => $closesAt,
                    'is_closed' => $isClosed,
                ],
            );
        }

        ContentCacheInvalidator::settingsChanged();
    }

    public function formatDisplayHours(string $branchId): string
    {
        $weekly = $this->getWeeklyHours($branchId);
        $segments = [];
        $index = 0;

        while ($index <= 6) {
            $signature = $this->daySignature($weekly[$index]);
            $start = $index;
            while ($index <= 6 && $this->daySignature($weekly[$index]) === $signature) {
                $index++;
            }
            $end = $index - 1;
            $segments[] = $this->formatSegment($weekly[$start], $start, $end);
        }

        return implode(' | ', array_filter($segments));
    }

    public function windowsForDay(string $branchId, Carbon $date): array
    {
        $weekly = $this->getWeeklyHours($branchId);
        $day = $weekly[(int) $date->dayOfWeek] ?? null;

        if ($day === null || ($day['is_closed'] ?? true)) {
            return [];
        }

        $open = $day['opens_at'] ?? '';
        $close = $day['closes_at'] ?? '';
        if ($open === '' || $close === '') {
            return [];
        }

        return [['open' => $open, 'close' => $close]];
    }

    private function daySignature(array $day): string
    {
        if ($day['is_closed'] ?? false) {
            return 'closed';
        }

        return ($day['opens_at'] ?? '').'-'.($day['closes_at'] ?? '');
    }

    private function formatSegment(array $day, int $start, int $end): string
    {
        $range = $start === $end
            ? self::DAY_NAMES[$start]
            : self::DAY_NAMES[$start].'–'.self::DAY_NAMES[$end];

        if ($day['is_closed'] ?? false) {
            return "{$range}: Closed";
        }

        $open = $day['opens_at'] ?? '';
        $close = $day['closes_at'] ?? '';
        if ($open === '' || $close === '') {
            return "{$range}: Closed";
        }

        return "{$range}: {$open}–{$close}";
    }

    private function formatTime(mixed $value): string
    {
        if ($value === null || $value === '') {
            return '';
        }

        return Carbon::parse((string) $value)->format('H:i');
    }

    private function normalizeTime(?string $value): ?string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return null;
        }
        if (! preg_match('/^\d{2}:\d{2}$/', $value)) {
            abort(422, 'Invalid time format');
        }

        return $value.':00';
    }

    private function assertBranch(string $branchId): Branch
    {
        return Branch::where('tenant_id', $this->tenant->id())->findOrFail($branchId);
    }
}
