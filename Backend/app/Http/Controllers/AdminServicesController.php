<?php

namespace App\Http\Controllers;

use App\Services\CatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminServicesController extends Controller
{
    public function __construct(private readonly CatalogService $catalog) {}

    public function index(): JsonResponse
    {
        return response()->json($this->catalog->adminList());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slug' => 'required|string|max:64',
            'category' => 'required|string',
            'name' => 'required|string|max:512',
            'description' => 'required|string',
            'price' => 'required|numeric',
            'currency' => 'nullable|string',
            'duration' => 'required|integer',
            'image_url' => 'required|string',
            'popular' => 'nullable|boolean',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
        ]);

        $service = $this->catalog->create([
            'category' => $data['category'],
            'slug' => $data['slug'],
            'name' => $data['name'],
            'description' => $data['description'],
            'price' => $data['price'],
            'currency' => $data['currency'] ?? '€',
            'duration' => $data['duration'],
            'image_url' => $data['image_url'],
            'popular' => $data['popular'] ?? false,
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => $data['is_active'] ?? true,
        ]);

        return response()->json($this->catalog->toAdmin($service), 201);
    }

    public function patch(string $serviceId, Request $request): JsonResponse
    {
        $data = $request->only([
            'slug', 'category', 'name', 'description', 'price', 'currency',
            'duration', 'image_url', 'popular', 'sort_order', 'is_active',
        ]);
        $service = $this->catalog->update($serviceId, array_filter($data, fn ($v) => $v !== null));

        return response()->json($this->catalog->toAdmin($service));
    }

    public function uploadImage(string $serviceId, Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file']);
        $file = $request->file('file');
        $ext = strtolower($file->getClientOriginalExtension());
        if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
            abort(400, 'Invalid file type');
        }
        if ($file->getSize() > 15 * 1024 * 1024) {
            abort(400, 'File too large');
        }
        $filename = Str::uuid()->toString().'.'.$ext;
        $file->storeAs('', $filename, 'services');
        $path = '/static/services/'.$filename;
        $service = $this->catalog->update($serviceId, ['image_url' => $path]);

        return response()->json($this->catalog->toAdmin($service));
    }

    public function destroy(string $serviceId): JsonResponse
    {
        $this->catalog->delete($serviceId);

        return response()->json(['ok' => true]);
    }
}
