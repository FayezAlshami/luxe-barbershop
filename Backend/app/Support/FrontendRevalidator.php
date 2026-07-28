<?php

namespace App\Support;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class FrontendRevalidator
{
    /**
     * @param  list<string>  $tags
     */
    public static function tags(array $tags): void
    {
        $url = config('barber.frontend_revalidate_url');
        $secret = config('barber.revalidate_secret');

        if (! $url || ! $secret || $tags === []) {
            return;
        }

        $payload = ['tags' => array_values(array_unique($tags))];

        app()->terminating(function () use ($url, $secret, $payload): void {
            try {
                Http::timeout(3)
                    ->withHeaders(['X-Revalidate-Secret' => $secret])
                    ->post($url, $payload)
                    ->throw();
            } catch (\Throwable $e) {
                Log::warning('Frontend cache revalidation failed', [
                    'url' => $url,
                    'tags' => $payload['tags'],
                    'error' => $e->getMessage(),
                ]);
            }
        });
    }

    public static function invalidateGroup(string $group): void
    {
        self::tags(PublicContentCache::frontendTagsForGroup($group));
    }

  /**
   * @param  list<string>  $groups
   */
    public static function invalidateGroups(array $groups): void
    {
        $tags = [];
        foreach ($groups as $group) {
            $tags = array_merge($tags, PublicContentCache::frontendTagsForGroup($group));
        }
        self::tags(array_values(array_unique($tags)));
    }
}
