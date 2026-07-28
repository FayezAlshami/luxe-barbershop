<?php

namespace Tests\Feature;

use App\Models\Branch;
use Database\Seeders\BranchSeeder;
use Database\Seeders\TenantSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BranchBookingEnabledTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([
            TenantSeeder::class,
            BranchSeeder::class,
        ]);
    }

    public function test_only_instance_branch_is_booking_enabled(): void
    {
        $instanceSlug = config('barber.instance_branch_id', 'maarssen');
        $enabled = Branch::where('is_booking_enabled', true)->get();

        $this->assertCount(1, $enabled);
        $this->assertSame($instanceSlug, $enabled->first()->slug);
    }
}
