<?php

namespace App\Http\Controllers;

use App\Services\ReviewService;
use App\Support\PublicContentCache;
use App\Support\PublicJsonResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewsController extends Controller
{
    public function __construct(private readonly ReviewService $reviews) {}

    public function publicList(): JsonResponse
    {
        return PublicJsonResponse::cached(
            PublicContentCache::GROUP_REVIEWS,
            'list',
            config('barber.cache.ttl.reviews'),
            fn () => $this->reviews->publicList(),
        );
    }

    public function adminList(): JsonResponse
    {
        return response()->json($this->reviews->adminList());
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file']);
        $image = $this->reviews->upload($request->file('file'), $request->only('reviewer_name', 'sort_order', 'display_mode'));

        return response()->json($this->reviews->toAdmin($image), 201);
    }

    public function patch(string $reviewId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'reviewer_name' => 'nullable|string',
            'sort_order' => 'nullable|integer',
            'display_mode' => 'nullable|in:portrait,landscape',
        ]);
        $image = $this->reviews->update($reviewId, array_filter($data, fn ($v) => $v !== null));

        return response()->json($this->reviews->toAdmin($image));
    }

    public function destroy(string $reviewId): JsonResponse
    {
        $this->reviews->delete($reviewId);

        return response()->json(['ok' => true]);
    }
}
