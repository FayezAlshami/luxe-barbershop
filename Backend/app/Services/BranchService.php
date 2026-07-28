<?php

namespace App\Services;

use App\Models\Branch;
use App\Support\ContentCacheInvalidator;
use Illuminate\Support\Str;

class BranchService
{
    public function __construct(
        private readonly TenantContext $tenant,
        private readonly BranchHoursService $hours,
        private readonly SocialAccountService $socialAccounts,
    ) {}

    public function publicList(): array
    {
        return Branch::where('tenant_id', $this->tenant->id())
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Branch $branch) => $this->toPublic($branch))
            ->all();
    }

    public function adminList(): array
    {
        return Branch::where('tenant_id', $this->tenant->id())
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Branch $branch) => $this->toAdmin($branch))
            ->all();
    }

    public function getBookingBranch(): Branch
    {
        $slug = config('barber.instance_branch_id', 'maarssen');

        $branch = Branch::where('tenant_id', $this->tenant->id())
            ->where('slug', $slug)
            ->where('is_booking_enabled', true)
            ->first();

        if ($branch === null) {
            abort(503, 'Booking branch not configured');
        }

        return $branch;
    }

    public function findOrFail(string $id): Branch
    {
        return Branch::where('tenant_id', $this->tenant->id())->findOrFail($id);
    }

    public function create(array $data): Branch
    {
        $data['id'] = $data['id'] ?? (string) Str::uuid();
        $data['tenant_id'] = $this->tenant->id();
        $data['created_at'] = $data['created_at'] ?? now('UTC');

        $branch = Branch::create($data);
        $this->enforceBookingEnabled($branch);
        $branch->save();
        ContentCacheInvalidator::settingsChanged();

        return $branch->fresh();
    }

    public function update(string $id, array $data): Branch
    {
        $branch = $this->findOrFail($id);
        $branch->fill($data);
        $this->enforceBookingEnabled($branch);
        $branch->save();
        ContentCacheInvalidator::settingsChanged();

        return $branch->fresh();
    }

    public function delete(string $id): void
    {
        $branch = $this->findOrFail($id);
        $branch->delete();
        ContentCacheInvalidator::settingsChanged();
    }

    public function toPublic(Branch $branch): array
    {
        $branchSocial = $this->socialAccounts->list($branch->id)
            ->where('is_active', true)
            ->values();
        $siteSocial = $this->socialAccounts->list(null)
            ->where('is_active', true)
            ->whereNull('branch_id')
            ->values();

        return [
            'id' => $branch->slug,
            'uuid' => $branch->id,
            'slug' => $branch->slug,
            'name' => $branch->name,
            'address' => $branch->address,
            'city' => $branch->city,
            'map_url' => $branch->map_url,
            'hero_image_path' => $branch->hero_image_path,
            'hero_image_url' => $this->heroImageUrl($branch->hero_image_path),
            'phone_1' => $branch->phone_1,
            'phone_1_type' => $branch->phone_1_type,
            'phone_2' => $branch->phone_2,
            'phone_2_type' => $branch->phone_2_type,
            'whatsapp_slot' => $branch->whatsapp_slot,
            'footer_primary_slot' => $branch->footer_primary_slot,
            'is_booking_enabled' => $branch->is_booking_enabled,
            'hours_display' => $this->hours->formatDisplayHours($branch->id),
            'operating_hours' => array_values($this->hours->getWeeklyHours($branch->id)),
            'social_accounts' => $branchSocial
                ->merge($siteSocial)
                ->map(fn ($account) => $this->socialAccounts->toAdmin($account))
                ->all(),
        ];
    }

    public function uploadHeroImage(string $id, \Illuminate\Http\UploadedFile $file): Branch
    {
        $branch = $this->findOrFail($id);
        $ext = strtolower($file->getClientOriginalExtension());
        if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'svg'], true)) {
            abort(400, 'Invalid file type');
        }
        if ($file->getSize() > 8 * 1024 * 1024) {
            abort(400, 'File too large');
        }
        if ($branch->hero_image_path) {
            $old = basename(parse_url($branch->hero_image_path, PHP_URL_PATH) ?: $branch->hero_image_path);
            if ($old !== '') {
                \Illuminate\Support\Facades\Storage::disk('branch-section')->delete($old);
            }
        }
        $filename = Str::uuid()->toString().'.'.$ext;
        $file->storeAs('', $filename, 'branch-section');
        $branch->hero_image_path = '/static/branch-section/'.$filename;
        $branch->save();
        ContentCacheInvalidator::settingsChanged();

        return $branch->fresh();
    }

    public function deleteHeroImage(string $id): Branch
    {
        $branch = $this->findOrFail($id);
        if ($branch->hero_image_path) {
            $old = basename(parse_url($branch->hero_image_path, PHP_URL_PATH) ?: $branch->hero_image_path);
            if ($old !== '') {
                \Illuminate\Support\Facades\Storage::disk('branch-section')->delete($old);
            }
        }
        $branch->hero_image_path = null;
        $branch->save();
        ContentCacheInvalidator::settingsChanged();

        return $branch->fresh();
    }

    private function heroImageUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }
        if (preg_match('#^https?://#i', $path)) {
            return $path;
        }

        return config('barber.public_base_url').$path;
    }

    public function toAdmin(Branch $branch): array
    {
        return array_merge($this->toPublic($branch), [
            'is_active' => $branch->is_active,
            'sort_order' => $branch->sort_order,
            'created_at' => $branch->created_at?->toIso8601String(),
        ]);
    }

    private function enforceBookingEnabled(Branch $branch): void
    {
        $instanceSlug = config('barber.instance_branch_id', 'maarssen');

        if ($branch->slug !== $instanceSlug) {
            $branch->is_booking_enabled = false;

            return;
        }

        if (! $branch->is_booking_enabled) {
            return;
        }

        Branch::where('tenant_id', $this->tenant->id())
            ->where('id', '!=', $branch->id)
            ->update(['is_booking_enabled' => false]);
    }
}
