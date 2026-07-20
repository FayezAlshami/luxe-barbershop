<?php

namespace Tests\Unit;

use App\Services\BranchScheduleService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class BranchScheduleTest extends TestCase
{
    use RefreshDatabase;
    private BranchScheduleService $schedule;

    protected function setUp(): void
    {
        parent::setUp();
        config(['barber.instance_branch_id' => 'breukelen']);
        $this->schedule = new BranchScheduleService;
    }

    #[Test]
    public function breukelen_sunday_is_closed(): void
    {
        $sunday = Carbon::parse('next sunday');
        $slots = $this->schedule->slotsForDay($sunday, 30);
        $this->assertEmpty($slots);
    }

    #[Test]
    public function breukelen_monday_starts_at_noon(): void
    {
        config(['barber.instance_branch_id' => 'breukelen']);
        $schedule = new BranchScheduleService;
        $monday = Carbon::parse('next monday');
        $slots = $schedule->slotsForDay($monday, 30);
        $this->assertNotEmpty($slots);
        $this->assertSame('12:00', $slots[0]);
    }

    #[Test]
    public function dordrecht_sunday_starts_at_ten(): void
    {
        config(['barber.instance_branch_id' => 'dordrecht']);
        $schedule = new BranchScheduleService;
        $sunday = Carbon::parse('next sunday');
        $slots = $schedule->slotsForDay($sunday, 30);
        $this->assertNotEmpty($slots);
        $this->assertSame('10:00', $slots[0]);
    }

    #[Test]
    public function duration_must_end_by_close(): void
    {
        config(['barber.instance_branch_id' => 'maarssen']);
        $schedule = new BranchScheduleService;
        $date = Carbon::parse('next monday');
        $slots30 = $schedule->slotsForDay($date, 30);
        $slots60 = $schedule->slotsForDay($date, 60);
        $this->assertGreaterThan(count($slots60), count($slots30));
        $this->assertSame('18:30', end($slots30));
        $this->assertSame('18:00', end($slots60));
    }

    #[Test]
    public function invalid_slot_outside_hours(): void
    {
        config(['barber.instance_branch_id' => 'maarssen']);
        $schedule = new BranchScheduleService;
        $date = Carbon::parse('next monday');
        $this->assertFalse($schedule->isValidSlot($date, '08:00', 30));
        $this->assertFalse($schedule->isValidSlot($date, '19:00', 30));
    }
}
