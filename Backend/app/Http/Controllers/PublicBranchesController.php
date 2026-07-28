<?php

namespace App\Http\Controllers;

use App\Services\BranchService;
use App\Support\PublicContentCache;
use App\Support\PublicJsonResponse;
use Illuminate\Http\JsonResponse;

class PublicBranchesController extends Controller
{
    public function __construct(private readonly BranchService $branches) {}

    public function index(): JsonResponse
    {
        return PublicJsonResponse::cached(
            PublicContentCache::GROUP_SETTINGS,
            'branches',
            config('barber.cache.ttl.settings'),
            fn () => $this->branches->publicList(),
        );
    }
}
