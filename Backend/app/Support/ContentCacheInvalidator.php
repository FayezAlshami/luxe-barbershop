<?php

namespace App\Support;

class ContentCacheInvalidator
{
    /**
     * @param  list<string>  $groups
   */
    public static function bumpAndRevalidate(array $groups): void
    {
        PublicContentCache::bumpMany($groups);
        FrontendRevalidator::invalidateGroups($groups);
    }

    public static function servicesChanged(): void
    {
        self::bumpAndRevalidate([PublicContentCache::GROUP_SERVICES]);
    }

    public static function galleryChanged(): void
    {
        self::bumpAndRevalidate([PublicContentCache::GROUP_GALLERY]);
    }

    public static function reviewsChanged(): void
    {
        self::bumpAndRevalidate([PublicContentCache::GROUP_REVIEWS]);
    }

    public static function settingsChanged(): void
    {
        self::bumpAndRevalidate([PublicContentCache::GROUP_SETTINGS]);
    }

    public static function closedDaysChanged(): void
    {
        self::bumpAndRevalidate([
            PublicContentCache::GROUP_CLOSED_DAYS,
            PublicContentCache::GROUP_BOOKING,
        ]);
    }

    public static function bookingChanged(): void
    {
        self::bumpAndRevalidate([PublicContentCache::GROUP_BOOKING]);
    }
}
