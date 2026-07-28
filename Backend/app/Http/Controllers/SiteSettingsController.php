<?php

namespace App\Http\Controllers;

use App\Services\SiteSettingsService;
use App\Support\PublicContentCache;
use App\Support\PublicJsonResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiteSettingsController extends Controller
{
    public function __construct(private readonly SiteSettingsService $settings) {}

    public function publicSettings(): JsonResponse
    {
        return PublicJsonResponse::cached(
            PublicContentCache::GROUP_SETTINGS,
            'all',
            config('barber.cache.ttl.settings'),
            fn () => $this->settings->getAll(),
        );
    }

    public function adminSettings(): JsonResponse
    {
        return response()->json($this->settings->getAll());
    }

    public function uploadLogo(Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file']);
        $this->settings->uploadLogo($request->file('file'));

        return response()->json($this->settings->getAll());
    }

    public function deleteLogo(): JsonResponse
    {
        $this->settings->deleteLogo();

        return response()->json($this->settings->getAll());
    }

    public function brandWordmark(Request $request): JsonResponse
    {
        $data = $request->validate(['text' => 'required|string|max:512']);
        $this->settings->setBrandWordmark($data['text']);

        return response()->json($this->settings->getAll());
    }
}
