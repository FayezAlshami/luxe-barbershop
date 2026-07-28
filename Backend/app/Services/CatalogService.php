<?php

namespace App\Services;

use App\Models\Service;
use App\Support\ContentCacheInvalidator;
use Illuminate\Support\Str;

class CatalogService
{
    public function __construct(
        private readonly TenantContext $tenant,
    ) {}

    public function publicList(): array
    {
        return Service::where('tenant_id', $this->tenant->id())
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Service $s) => $this->toPublic($s))
            ->all();
    }

    public function adminList(): array
    {
        return Service::where('tenant_id', $this->tenant->id())
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Service $s) => $this->toAdmin($s))
            ->all();
    }

    public function create(array $data): Service
    {
        $slug = trim((string) ($data['slug'] ?? ''));
        if ($slug === '') {
            abort(422, 'Slug is required');
        }

        if (Service::where('tenant_id', $this->tenant->id())->where('slug', $slug)->exists()) {
            abort(409, 'Service slug already exists');
        }

        $service = Service::create([
            ...$data,
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id(),
            'slug' => $slug,
        ]);
        ContentCacheInvalidator::servicesChanged();

        return $service;
    }

    public function update(string $id, array $data): Service
    {
        $service = $this->findOrFail($id);

        if (isset($data['slug'])) {
            $slug = trim((string) $data['slug']);
            if ($slug === '') {
                abort(422, 'Slug is required');
            }
            $exists = Service::where('tenant_id', $this->tenant->id())
                ->where('slug', $slug)
                ->where('id', '!=', $service->id)
                ->exists();
            if ($exists) {
                abort(409, 'Service slug already exists');
            }
            $data['slug'] = $slug;
        }

        $service->update($data);
        ContentCacheInvalidator::servicesChanged();

        return $service->fresh();
    }

    public function delete(string $id): void
    {
        $service = $this->findOrFail($id);
        $service->delete();
        ContentCacheInvalidator::servicesChanged();
    }

    public function toPublic(Service $s): array
    {
        return [
            'id' => $s->id,
            'slug' => $s->slug,
            'category' => $s->category,
            'name' => $s->name,
            'description' => $s->description,
            'price' => (float) $s->price,
            'currency' => $s->currency,
            'duration' => $s->duration,
            'image' => $this->imageUrl($s->image_url),
            'popular' => $s->popular,
        ];
    }

    public function toAdmin(Service $s): array
    {
        return [
            'id' => $s->id,
            'slug' => $s->slug,
            'category' => $s->category,
            'name' => $s->name,
            'description' => $s->description,
            'price' => (float) $s->price,
            'currency' => $s->currency,
            'duration' => $s->duration,
            'image_url' => $s->image_url,
            'image' => $this->imageUrl($s->image_url),
            'popular' => $s->popular,
            'sort_order' => $s->sort_order,
            'is_active' => $s->is_active,
        ];
    }

    private function findOrFail(string $id): Service
    {
        return Service::where('tenant_id', $this->tenant->id())->findOrFail($id);
    }

    private function imageUrl(string $path): string
    {
        if ($path === '') {
            return '';
        }
        if (preg_match('#^https?://#i', $path)) {
            return $path;
        }

        return config('barber.public_base_url').$path;
    }
}
