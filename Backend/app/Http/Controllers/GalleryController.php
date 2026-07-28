<?php

namespace App\Http\Controllers;

use App\Services\GalleryService;
use App\Support\PublicContentCache;
use App\Support\PublicJsonResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GalleryController extends Controller
{
    public function __construct(private readonly GalleryService $gallery) {}

    public function publicList(): JsonResponse
    {
        return PublicJsonResponse::cached(
            PublicContentCache::GROUP_GALLERY,
            'list',
            config('barber.cache.ttl.gallery'),
            fn () => $this->gallery->publicList(),
        );
    }

    public function adminList(): JsonResponse
    {
        return response()->json($this->gallery->adminList());
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file']);
        $image = $this->gallery->upload($request->file('file'), $request->only('alt', 'width', 'height', 'category', 'sort_order', 'object_fit'));

        return response()->json($this->gallery->toAdmin($image), 201);
    }

    public function destroy(string $imageId): JsonResponse
    {
        $this->gallery->delete($imageId);

        return response()->json(['ok' => true]);
    }

    public function replace(string $imageId, Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file']);
        $image = $this->gallery->replace($imageId, $request->file('file'), $request->only('alt', 'width', 'height', 'object_fit'));

        return response()->json($this->gallery->toAdmin($image));
    }

    public function patch(string $imageId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'alt' => 'nullable|string',
            'width' => 'nullable|integer',
            'height' => 'nullable|integer',
            'category' => 'nullable|string',
            'sort_order' => 'nullable|integer',
            'object_fit' => 'nullable|string',
        ]);
        $image = $this->gallery->update($imageId, array_filter($data, fn ($v) => $v !== null));

        return response()->json($this->gallery->toAdmin($image));
    }
}
