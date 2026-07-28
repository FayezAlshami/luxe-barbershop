<?php

namespace App\Support;

use Closure;
use Illuminate\Support\Facades\Cache;

/**
 * Versioned application cache for public CMS data.
 * Bumping a group version instantly invalidates all keys under that group.
 */
class PublicContentCache
{
    public const GROUP_SERVICES = 'services';

    public const GROUP_GALLERY = 'gallery';

    public const GROUP_REVIEWS = 'reviews';

    public const GROUP_SETTINGS = 'settings';

    public const GROUP_CLOSED_DAYS = 'closed_days';

    public const GROUP_BOOKING = 'booking';

    public static function remember(string $group, string $key, int $ttlSeconds, Closure $callback): mixed
    {
        $cacheKey = self::key($group, $key);

        return Cache::remember($cacheKey, $ttlSeconds, $callback);
    }

    public static function bump(string $group): void
    {
        $versionKey = self::versionKey($group);
        if (! Cache::has($versionKey)) {
            Cache::forever($versionKey, 1);

            return;
        }
        Cache::increment($versionKey);
    }

    public static function bumpMany(array $groups): void
    {
        foreach (array_unique($groups) as $group) {
            self::bump($group);
        }
    }

    public static function version(string $group): int
    {
        return (int) Cache::get(self::versionKey($group), 1);
    }

    public static function versionHeader(string $group): string
    {
        return $group.':'.self::version($group);
    }

    /** @return list<string> */
    public static function frontendTagsForGroup(string $group): array
    {
        return match ($group) {
            self::GROUP_SERVICES => ['services', 'home'],
            self::GROUP_GALLERY => ['gallery', 'home'],
            self::GROUP_REVIEWS => ['reviews', 'home'],
            self::GROUP_SETTINGS => ['settings', 'layout', 'home'],
            self::GROUP_CLOSED_DAYS => ['closed-days', 'booking', 'home'],
            self::GROUP_BOOKING => ['booking', 'availability'],
            default => [$group],
        };
    }

    public static function branchPrefix(): string
    {
        return 'barber:'.config('barber.instance_branch_id', 'default');
    }

    private static function key(string $group, string $key): string
    {
        return self::branchPrefix().':'.$group.':v'.self::version($group).':'.$key;
    }

    private static function versionKey(string $group): string
    {
        return self::branchPrefix().':version:'.$group;
    }
}
