<?php

namespace App\Services;

use App\Models\SiteSetting;
use Carbon\Carbon;

class BranchScheduleService
{
    public const SLOT_STEP_MINUTES = 30;

    private const DEFAULT_SCHEDULES = [
        'maarssen' => [
            0 => [['open' => '12:00', 'close' => '19:00']],
            1 => [['open' => '09:00', 'close' => '19:00']],
            2 => [['open' => '09:00', 'close' => '19:00']],
            3 => [['open' => '09:00', 'close' => '19:00']],
            4 => [['open' => '09:00', 'close' => '19:00']],
            5 => [['open' => '09:00', 'close' => '19:00']],
            6 => [['open' => '09:00', 'close' => '19:00']],
        ],
        'dordrecht' => [
            0 => [['open' => '10:00', 'close' => '19:00']],
            1 => [['open' => '09:00', 'close' => '19:00']],
            2 => [['open' => '09:00', 'close' => '19:00']],
            3 => [['open' => '09:00', 'close' => '19:00']],
            4 => [['open' => '09:00', 'close' => '19:00']],
            5 => [['open' => '09:00', 'close' => '19:00']],
            6 => [['open' => '09:00', 'close' => '19:00']],
        ],
        'breukelen' => [
            0 => [],
            1 => [['open' => '12:00', 'close' => '19:00']],
            2 => [['open' => '09:00', 'close' => '19:00']],
            3 => [['open' => '09:00', 'close' => '19:00']],
            4 => [['open' => '09:00', 'close' => '19:00']],
            5 => [['open' => '09:00', 'close' => '19:00']],
            6 => [['open' => '09:00', 'close' => '19:00']],
        ],
    ];

    public function __construct(
        private readonly string $branchId = '',
    ) {}

    public function branchId(): string
    {
        return $this->branchId ?: config('barber.instance_branch_id', 'maarssen');
    }

    public function schedule(): array
    {
        $key = 'branch_schedule_'.$this->branchId();
        $row = SiteSetting::find($key);
        if ($row && $row->value) {
            $decoded = json_decode($row->value, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }

        return self::DEFAULT_SCHEDULES[$this->branchId()] ?? self::DEFAULT_SCHEDULES['maarssen'];
    }

    public function slotsForDay(Carbon $date, int $durationMinutes): array
    {
        $weekday = (int) $date->dayOfWeek; // 0=Sunday
        $windows = $this->schedule()[$weekday] ?? [];
        $slots = [];

        foreach ($windows as $window) {
            $open = $this->parseTime($window['open']);
            $close = $this->parseTime($window['close']);
            $cursor = $open->copy();

            while ($cursor->copy()->addMinutes($durationMinutes)->lte($close)) {
                $slots[] = $cursor->format('H:i');
                $cursor->addMinutes(self::SLOT_STEP_MINUTES);
            }
        }

        return $slots;
    }

    public function isValidSlot(Carbon $date, string $timeSlot, int $durationMinutes): bool
    {
        return in_array($timeSlot, $this->slotsForDay($date, $durationMinutes), true);
    }

    private function parseTime(string $time): Carbon
    {
        return Carbon::createFromFormat('H:i', $time);
    }
}
