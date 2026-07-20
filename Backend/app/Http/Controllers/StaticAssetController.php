<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class StaticAssetController extends Controller
{
    private const IMMUTABLE_AREAS = ['gallery', 'services', 'reviews', 'branch-section'];

    public function serve(string $area, string $filename): BinaryFileResponse
    {
        $disk = match ($area) {
            'gallery' => 'gallery',
            'services' => 'services',
            'reviews' => 'reviews',
            'logo' => 'logo',
            'branch-section' => 'branch-section',
            default => abort(404),
        };

        if (! Storage::disk($disk)->exists($filename)) {
            abort(404);
        }

        $path = Storage::disk($disk)->path($filename);
        $response = response()->file($path);

        $cache = in_array($area, self::IMMUTABLE_AREAS, true)
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=3600, must-revalidate';
        $response->headers->set('Cache-Control', $cache);

        return $response;
    }
}
