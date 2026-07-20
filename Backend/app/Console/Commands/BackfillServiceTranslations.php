<?php

namespace App\Console\Commands;

use App\Models\Service;
use App\Services\TranslationService;
use Illuminate\Console\Command;

class BackfillServiceTranslations extends Command
{
    protected $signature = 'services:backfill-translations {--dry-run}';

    protected $description = 'Backfill empty service name/description translations';

    public function handle(TranslationService $translation): int
    {
        $dryRun = $this->option('dry-run');
        $locales = config('barber.locales', ['en', 'ar', 'fr', 'nl', 'tr']);

        foreach (Service::all() as $service) {
            $changed = false;
            $names = $service->name_json ?? [];
            $descriptions = $service->description_json ?? [];

            foreach (['name' => &$names, 'description' => &$descriptions] as $field => &$data) {
                $source = $data['en'] ?? $data['nl'] ?? '';
                if ($source === '') {
                    continue;
                }
                foreach ($locales as $locale) {
                    if ($locale === 'en' || ! empty($data[$locale])) {
                        continue;
                    }
                    if ($dryRun) {
                        $this->line("Would translate {$service->id} {$field} -> {$locale}");
                        continue;
                    }
                    $result = $translation->translate('en', $source, [$locale]);
                    $data[$locale] = $result[$locale] ?? '';
                    $changed = true;
                }
            }

            if ($changed && ! $dryRun) {
                $service->update(['name_json' => $names, 'description_json' => $descriptions]);
                $this->line("Updated {$service->id}");
            }
        }

        return self::SUCCESS;
    }
}
