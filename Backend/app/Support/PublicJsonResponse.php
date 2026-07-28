<?php

namespace App\Support;

use Closure;
use Illuminate\Http\JsonResponse;

class PublicJsonResponse
{
    public static function cached(string $group, string $key, int $ttlSeconds, Closure $resolver): JsonResponse
    {
        $data = PublicContentCache::remember($group, $key, $ttlSeconds, $resolver);

        return self::withPublicHeaders(response()->json($data), $group);
    }

    public static function fresh(mixed $data, string $cacheControl = 'private, no-store, no-cache'): JsonResponse
    {
        return response()->json($data)->header('Cache-Control', $cacheControl);
    }

    public static function withPublicHeaders(JsonResponse $response, string $group): JsonResponse
    {
        return $response
            ->header('Cache-Control', 'public, max-age=0, must-revalidate')
            ->header('X-Content-Cache-Version', PublicContentCache::versionHeader($group));
    }
}
