<?php

use App\Http\Controllers\AdminAnalyticsController;
use App\Http\Controllers\AdminBookingController;
use App\Http\Controllers\AdminBranchesController;
use App\Http\Controllers\AdminClosedDaysController;
use App\Http\Controllers\AdminServicesController;
use App\Http\Controllers\AdminSocialAccountsController;
use App\Http\Controllers\AdminUsersController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\GalleryController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\PublicBranchesController;
use App\Http\Controllers\PublicSiteController;
use App\Http\Controllers\ReviewsController;
use App\Http\Controllers\SiteSettingsController;
use App\Http\Controllers\StaticAssetController;
use App\Http\Middleware\EnsureAdmin;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::post('/auth/login', [AuthController::class, 'login']);
Route::middleware('auth:sanctum')->get('/auth/me', [AuthController::class, 'me']);

Route::get('/public/branches', [PublicBranchesController::class, 'index']);
Route::get('/public/services', [PublicSiteController::class, 'services']);
Route::get('/public/booking/availability', [PublicSiteController::class, 'availability']);
Route::get('/public/booking/closed-days', [PublicSiteController::class, 'closedDays']);
Route::get('/public/booking/nearest', [PublicSiteController::class, 'nearest']);
Route::post('/public/bookings', [PublicSiteController::class, 'createBooking']);

Route::get('/gallery/public', [GalleryController::class, 'publicList']);
Route::get('/reviews/public', [ReviewsController::class, 'publicList']);
Route::get('/settings/site', [SiteSettingsController::class, 'publicSettings']);

Route::get('/static/{area}/{filename}', [StaticAssetController::class, 'serve'])
    ->where('filename', '.*');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/admin/appointments', [AdminBookingController::class, 'index']);
    Route::get('/admin/appointments/new-count', [AdminBookingController::class, 'newCount']);
    Route::patch('/admin/appointments/{appointmentId}', [AdminBookingController::class, 'patch']);
});

Route::middleware(['auth:sanctum', EnsureAdmin::class])->group(function () {
    Route::get('/admin/users', [AdminUsersController::class, 'index']);
    Route::patch('/admin/users/{userId}', [AdminUsersController::class, 'update']);

    Route::get('/admin/gallery', [GalleryController::class, 'adminList']);
    Route::post('/admin/gallery', [GalleryController::class, 'store']);
    Route::delete('/admin/gallery/{imageId}', [GalleryController::class, 'destroy']);
    Route::post('/admin/gallery/{imageId}/replace', [GalleryController::class, 'replace']);
    Route::patch('/admin/gallery/{imageId}', [GalleryController::class, 'patch']);

    Route::get('/admin/closed-days', [AdminClosedDaysController::class, 'index']);
    Route::post('/admin/closed-days', [AdminClosedDaysController::class, 'store']);
    Route::delete('/admin/closed-days/{closedDate}', [AdminClosedDaysController::class, 'destroy']);

    Route::get('/admin/branches', [AdminBranchesController::class, 'index']);
    Route::post('/admin/branches', [AdminBranchesController::class, 'store']);
    Route::patch('/admin/branches/{branchId}', [AdminBranchesController::class, 'patch']);
    Route::delete('/admin/branches/{branchId}', [AdminBranchesController::class, 'destroy']);
    Route::put('/admin/branches/{branchId}/hours', [AdminBranchesController::class, 'updateHours']);
    Route::post('/admin/branches/{branchId}/hero-image', [AdminBranchesController::class, 'uploadHeroImage']);
    Route::delete('/admin/branches/{branchId}/hero-image', [AdminBranchesController::class, 'deleteHeroImage']);

    Route::get('/admin/social-accounts', [AdminSocialAccountsController::class, 'index']);
    Route::post('/admin/social-accounts', [AdminSocialAccountsController::class, 'store']);
    Route::patch('/admin/social-accounts/{accountId}', [AdminSocialAccountsController::class, 'patch']);
    Route::delete('/admin/social-accounts/{accountId}', [AdminSocialAccountsController::class, 'destroy']);
    Route::post('/admin/social-accounts/reorder', [AdminSocialAccountsController::class, 'reorder']);

    Route::get('/admin/services', [AdminServicesController::class, 'index']);
    Route::post('/admin/services', [AdminServicesController::class, 'store']);
    Route::patch('/admin/services/{serviceId}', [AdminServicesController::class, 'patch']);
    Route::post('/admin/services/{serviceId}/image', [AdminServicesController::class, 'uploadImage']);
    Route::delete('/admin/services/{serviceId}', [AdminServicesController::class, 'destroy']);

    Route::get('/admin/reviews', [ReviewsController::class, 'adminList']);
    Route::post('/admin/reviews', [ReviewsController::class, 'store']);
    Route::patch('/admin/reviews/{reviewId}', [ReviewsController::class, 'patch']);
    Route::delete('/admin/reviews/{reviewId}', [ReviewsController::class, 'destroy']);

    Route::get('/admin/analytics', [AdminAnalyticsController::class, 'index']);

    Route::get('/admin/settings', [SiteSettingsController::class, 'adminSettings']);
    Route::post('/admin/settings/logo', [SiteSettingsController::class, 'uploadLogo']);
    Route::put('/admin/settings/logo', [SiteSettingsController::class, 'uploadLogo']);
    Route::delete('/admin/settings/logo', [SiteSettingsController::class, 'deleteLogo']);
    Route::put('/admin/settings/brand-wordmark', [SiteSettingsController::class, 'brandWordmark']);
});
