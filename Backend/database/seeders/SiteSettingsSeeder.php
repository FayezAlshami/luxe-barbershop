<?php

namespace Database\Seeders;

use App\Models\SiteSetting;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class SiteSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now('UTC');

        SiteSetting::updateOrCreate(
            ['key' => 'site.brand_wordmark'],
            ['value' => 'LUXE', 'updated_at' => $now],
        );
    }
}
