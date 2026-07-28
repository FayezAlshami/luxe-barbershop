<?php

namespace App\Services;

use App\Models\ReviewImage;
use App\Support\ContentCacheInvalidator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

class ReviewService
{
    public function __construct(
        private readonly TenantContext $tenant,
    ) {}
    private const ALLOWED = ['jpg', 'jpeg', 'png', 'webp'];

    private const MAX_BYTES = 10 * 1024 * 1024;

    public function publicList(): array
    {
        return ReviewImage::orderBy('sort_order')->get()->map(fn ($img) => $this->toPublic($img))->all();
    }

    public function adminList(): array
    {
        return ReviewImage::orderBy('sort_order')->get()->map(fn ($img) => $this->toAdmin($img))->all();
    }

    public function upload(UploadedFile $file, array $meta): ReviewImage
    {
        $filename = $this->store($file);

        $image = ReviewImage::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id(),
            'filename' => $filename,
            'reviewer_name' => $meta['reviewer_name'] ?? '',
            'sort_order' => (int) ($meta['sort_order'] ?? 0),
            'display_mode' => in_array($meta['display_mode'] ?? 'portrait', ['portrait', 'landscape'], true)
                ? $meta['display_mode'] : 'portrait',
            'created_at' => now('UTC'),
        ]);
        ContentCacheInvalidator::reviewsChanged();

        return $image;
    }

    public function update(string $id, array $data): ReviewImage
    {
        $image = ReviewImage::findOrFail($id);
        $image->update($data);
        ContentCacheInvalidator::reviewsChanged();

        return $image;
    }

    public function delete(string $id): void
    {
        $image = ReviewImage::findOrFail($id);
        \Storage::disk('reviews')->delete($image->filename);
        $image->delete();
        ContentCacheInvalidator::reviewsChanged();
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
        $file->storeAs('', $filename, 'reviews');

        return $filename;
    }

    public function toPublic(ReviewImage $img): array
    {
        return [
            'id' => $img->id,
            'src' => config('barber.public_base_url').'/static/reviews/'.$img->filename,
            'reviewer_name' => $img->reviewer_name,
            'sort_order' => $img->sort_order,
            'display_mode' => $img->display_mode,
        ];
    }

    public function toAdmin(ReviewImage $img): array
    {
        return array_merge($this->toPublic($img), [
            'filename' => $img->filename,
            'created_at' => $img->created_at?->toIso8601String(),
        ]);
    }
}
