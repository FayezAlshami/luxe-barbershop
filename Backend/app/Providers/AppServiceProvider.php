<?php

namespace App\Providers;

use App\Services\TenantContext;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(TenantContext::class);
    }

    public function boot(): void
    {
        foreach (['gallery', 'services', 'reviews', 'logo', 'branch-section'] as $dir) {
            $path = storage_path("app/public/{$dir}");
            if (! is_dir($path)) {
                mkdir($path, 0755, true);
            }
        }
    }
}
