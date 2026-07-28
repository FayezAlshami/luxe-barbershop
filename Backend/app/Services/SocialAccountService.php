<?php

namespace App\Services;

use App\Models\SocialAccount;
use App\Support\ContentCacheInvalidator;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class SocialAccountService
{
    public function __construct(
        private readonly TenantContext $tenant,
    ) {}

    public function list(?string $branchId = null): Collection
    {
        $query = SocialAccount::where('tenant_id', $this->tenant->id())
            ->orderBy('sort_order');

        if ($branchId !== null) {
            $query->where('branch_id', $branchId);
        }

        return $query->get();
    }

    public function adminList(?string $branchId = null): array
    {
        return $this->list($branchId)
            ->map(fn (SocialAccount $account) => $this->toAdmin($account))
            ->all();
    }

    public function create(array $data): SocialAccount
    {
        $account = SocialAccount::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id(),
            'branch_id' => $data['branch_id'] ?? null,
            'platform' => $data['platform'],
            'url' => $data['url'],
            'username' => $data['username'] ?? '',
            'label' => $data['label'] ?? '',
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => (bool) ($data['is_active'] ?? true),
            'created_at' => now('UTC'),
        ]);
        ContentCacheInvalidator::settingsChanged();

        return $account;
    }

    public function update(string $id, array $data): SocialAccount
    {
        $account = $this->findOrFail($id);
        $account->update($data);
        ContentCacheInvalidator::settingsChanged();

        return $account->fresh();
    }

    public function delete(string $id): void
    {
        $this->findOrFail($id)->delete();
        ContentCacheInvalidator::settingsChanged();
    }

    public function reorder(array $orderedIds): void
    {
        foreach (array_values($orderedIds) as $index => $id) {
            SocialAccount::where('tenant_id', $this->tenant->id())
                ->where('id', $id)
                ->update(['sort_order' => $index]);
        }
        ContentCacheInvalidator::settingsChanged();
    }

    public function activate(string $id): SocialAccount
    {
        $account = $this->findOrFail($id);
        $account->is_active = true;
        $account->save();
        ContentCacheInvalidator::settingsChanged();

        return $account;
    }

    public function deactivate(string $id): SocialAccount
    {
        $account = $this->findOrFail($id);
        $account->is_active = false;
        $account->save();
        ContentCacheInvalidator::settingsChanged();

        return $account;
    }

    public function toAdmin(SocialAccount $account): array
    {
        return [
            'id' => $account->id,
            'branch_id' => $account->branch_id,
            'platform' => $account->platform,
            'url' => $account->url,
            'username' => $account->username,
            'label' => $account->label,
            'sort_order' => $account->sort_order,
            'is_active' => $account->is_active,
            'created_at' => $account->created_at?->toIso8601String(),
        ];
    }

    private function findOrFail(string $id): SocialAccount
    {
        return SocialAccount::where('tenant_id', $this->tenant->id())->findOrFail($id);
    }
}
