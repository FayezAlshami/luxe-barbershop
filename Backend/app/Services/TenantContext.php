<?php

namespace App\Services;

use App\Models\Tenant;

class TenantContext
{
    private ?Tenant $tenant = null;

    public function id(): string
    {
        return $this->tenant()->id;
    }

    public function tenant(): Tenant
    {
        if ($this->tenant === null) {
            $this->tenant = Tenant::where('slug', 'luxe')->first()
                ?? Tenant::query()->orderBy('created_at')->first();

            if ($this->tenant === null) {
                abort(500, 'No tenant configured');
            }
        }

        return $this->tenant;
    }
}
