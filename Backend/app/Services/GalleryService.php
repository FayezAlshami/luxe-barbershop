<?php

namespace App\Services;

use App\Models\GalleryImage;
use App\Support\ContentCacheInvalidator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

class GalleryService
{
    public function __construct(
        private readonly TenantContext $tenant,
    ) {}
    private const ALLOWED = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

    private const MAX_BYTES = 15 * 1024 * 1024;

    public function publicList(): array
    {
        return GalleryImage::orderBy('sort_order')->get()->map(fn ($img) => $this->toPublic($img))->all();
    }

    public function adminList(): array
    {
        return GalleryImage::orderBy('sort_order')->get()->map(fn ($img) => $this->toAdmin($img))->all();
    }

    public function upload(UploadedFile $file, array $meta): GalleryImage
    {
        $filename = $this->store($file);
        $image = GalleryImage::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id(),
            'filename' => $filename,
            'alt' => $meta['alt'] ?? '',
            'width' => (int) ($meta['width'] ?? 800),
            'height' => (int) ($meta['height'] ?? 600),
            'category' => $meta['category'] ?? 'haircut',
            'sort_order' => (int) ($meta['sort_order'] ?? 0),
            'object_fit' => $meta['object_fit'] ?? 'cover',
            'created_at' => now('UTC'),
        ]);
        ContentCacheInvalidator::galleryChanged();

        return $image;
    }

    public function replace(string $id, UploadedFile $file, array $meta): GalleryImage
    {
        $image = GalleryImage::findOrFail($id);
        \Storage::disk('gallery')->delete($image->filename);
        $image->filename = $this->store($file);
        $image->fill(array_filter([
            'alt' => $meta['alt'] ?? null,
            'width' => $meta['width'] ?? null,
            'height' => $meta['height'] ?? null,
            'object_fit' => $meta['object_fit'] ?? null,
        ], fn ($v) => $v !== null));
        $image->save();
        ContentCacheInvalidator::galleryChanged();

        return $image;
    }

    public function update(string $id, array $data): GalleryImage
    {
        $image = GalleryImage::findOrFail($id);
        $image->update($data);
        ContentCacheInvalidator::galleryChanged();

        return $image;
    }

    public function delete(string $id): void
    {
        $image = GalleryImage::findOrFail($id);
        \Storage::disk('gallery')->delete($image->filename);
        $image->delete();
        ContentCacheInvalidator::galleryChanged();
    }

    private function store(UploadedFile $file): string
    {
        $ext = strtolower($file->getClientOriginalExtension());
        if (! in_array($ext, self::ALLOWED, true)) {
            abort(400, 'Invalid file type');
        }
        if ($file->getSize() > self::MAX_BYTES) {
            abort(400, 'File too large');
        }
        $filename = Str::uuid()->toString().'.'.$ext;
        $file->storeAs('', $filename, 'gallery');

        return $filename;
    }

    public function toPublic(GalleryImage $img): array
    {
        return [
            'id' => $img->id,
            'src' => config('barber.public_base_url').'/static/gallery/'.$img->filename,
            'alt' => $img->alt,
            'width' => $img->width,
            'height' => $img->height,
            'category' => $img->category,
            'object_fit' => $img->object_fit,
        ];
    }

    public function toAdmin(GalleryImage $img): array
    {
        return array_merge($this->toPublic($img), [
            'filename' => $img->filename,
            'sort_order' => $img->sort_order,
            'created_at' => $img->created_at?->toIso8601String(),
        ]);
    }
}
