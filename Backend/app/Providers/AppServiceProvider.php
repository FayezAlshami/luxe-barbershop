<?php

namespace App\Providers;

use App\Services\BookingService;
use App\Services\BranchScheduleService;
use App\Services\ClosedDayService;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(BranchScheduleService::class, function () {
            return new BranchScheduleService(config('barber.instance_branch_id'));
        });

        $this->app->singleton(BookingService::class, function ($app) {
            return new BookingService(
                $app->make(BranchScheduleService::class),
                $app->make(ClosedDayService::class),
            );
        });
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
