<?php

namespace App\Services;

use App\Models\Service;

class CatalogService
{
    public function publicList(): array
    {
        return Service::where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Service $s) => $this->toPublic($s))
            ->all();
    }

    public function adminList(): array
    {
        return Service::orderBy('sort_order')->get()->map(fn (Service $s) => $this->toAdmin($s))->all();
    }

    public function create(array $data): Service
    {
        if (Service::find($data['id'])) {
            abort(409, 'Service id already exists');
        }

        return Service::create($data);
    }

    public function update(string $id, array $data): Service
    {
        $service = Service::findOrFail($id);
        if (isset($data['name']) && is_array($data['name'])) {
            $data['name_json'] = array_merge($service->name_json ?? [], $data['name']);
            unset($data['name']);
        }
        if (isset($data['description']) && is_array($data['description'])) {
            $data['description_json'] = array_merge($service->description_json ?? [], $data['description']);
            unset($data['description']);
        }
        $service->update($data);

        return $service->fresh();
    }

    public function delete(string $id): void
    {
        $service = Service::findOrFail($id);
        \App\Models\Appointment::where('service_id', $id)->update(['service_id' => null]);
        $service->delete();
    }

    public function toPublic(Service $s): array
    {
        return [
            'id' => $s->id,
            'category' => $s->category,
            'name' => $s->name_json,
            'description' => $s->description_json,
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
            'category' => $s->category,
            'name' => $s->name_json,
            'description' => $s->description_json,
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
