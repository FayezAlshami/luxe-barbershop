<?php

namespace App\Console\Commands;

use App\Models\SiteSetting;
use Illuminate\Console\Command;

class SyncBranchSocialLinks extends Command
{
    protected $signature = 'branch:sync-social-links';

    protected $description = 'Write canonical social links for all branches into site_settings';

    private const LINKS = [
        'maarssen' => [
            'instagram' => 'https://www.instagram.com/luxebarbermaarssen/',
            'facebook' => 'https://www.facebook.com/luxebarbermaarssen/',
        ],
        'dordrecht' => [
            'instagram' => 'https://www.instagram.com/luxebarberdordrecht/',
            'facebook' => 'https://www.facebook.com/luxebarberdordrecht/',
        ],
        'breukelen' => [
            'instagram' => 'https://www.instagram.com/luxebarberbreukelen/',
            'facebook' => 'https://www.facebook.com/luxebarberbreukelen/',
        ],
    ];

    public function handle(): int
    {
        foreach (self::LINKS as $branchId => $links) {
            SiteSetting::updateOrCreate(
                ['key' => "branch_social_{$branchId}"],
                ['value' => json_encode($links), 'updated_at' => now('UTC')]
            );
            $this->line("  synced {$branchId}");
        }

        return self::SUCCESS;
    }
}
