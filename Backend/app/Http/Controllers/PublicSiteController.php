<?php

namespace App\Http\Controllers;

use App\Services\AppointmentBroadcastService;
use App\Services\BookingAvailabilityService;
use App\Services\BookingService;
use App\Services\CatalogService;
use App\Support\AppointmentPresenter;
use App\Support\PublicContentCache;
use App\Support\PublicJsonResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSiteController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalog,
        private readonly BookingService $booking,
        private readonly BookingAvailabilityService $availability,
        private readonly AppointmentBroadcastService $broadcast,
    ) {}

    public function services(): JsonResponse
    {
        return PublicJsonResponse::cached(
            PublicContentCache::GROUP_SERVICES,
            'list',
            config('barber.cache.ttl.services'),
            fn () => $this->catalog->publicList(),
        );
    }

    public function availability(Request $request): JsonResponse
    {
        $from = $request->query('from') ? Carbon::parse($request->query('from')) : null;
        $days = (int) $request->query('days', 14);
        $duration = (int) $request->query('duration', 30);
        $fromKey = ($from ?? Carbon::today())->toDateString();
        $cacheKey = "availability:{$fromKey}:{$days}:{$duration}";

        return PublicJsonResponse::cached(
            PublicContentCache::GROUP_BOOKING,
            $cacheKey,
            config('barber.cache.ttl.booking_availability'),
            fn () => $this->booking->availabilityForRange($from, $days, $duration),
        )->header('Cache-Control', 'private, no-store, no-cache');
    }

    public function closedDays(Request $request): JsonResponse
    {
        $from = $request->query('from') ? Carbon::parse($request->query('from')) : Carbon::today();
        $days = (int) $request->query('days', 60);
        $cacheKey = 'closed:'.$from->toDateString().':'.$days;

        return PublicJsonResponse::cached(
            PublicContentCache::GROUP_CLOSED_DAYS,
            $cacheKey,
            config('barber.cache.ttl.closed_days'),
            fn () => ['dates' => $this->availability->publicClosedDates($from, $days)],
        );
    }

    public function nearest(Request $request): JsonResponse
    {
        $data = $request->validate(['service_id' => 'required|string']);
        $from = $request->query('from') ? Carbon::parse($request->query('from')) : null;
        $duration = (int) $request->query('duration', 30);
        $extra = $request->query('extra_service_id', []);
        if (! is_array($extra)) {
            $extra = [$extra];
        }
        $fromKey = ($from ?? Carbon::tomorrow())->toDateString();
        $extraKey = implode(',', $extra);
        $cacheKey = "nearest:{$data['service_id']}:{$fromKey}:{$duration}:{$extraKey}";

        return PublicJsonResponse::cached(
            PublicContentCache::GROUP_BOOKING,
            $cacheKey,
            config('barber.cache.ttl.booking_nearest'),
            function () use ($data, $extra, $from, $duration) {
                $slot = $this->booking->nearestAvailable($data['service_id'], $extra, $from, $duration);
                if (! $slot) {
                    return ['found' => false];
                }

                return ['found' => true, ...$slot];
            },
        )->header('Cache-Control', 'private, no-store, no-cache');
    }

    public function createBooking(Request $request): JsonResponse
    {
        $data = $request->validate([
            'service_id' => 'required|string',
            'extra_service_ids' => 'array',
            'extra_service_ids.*' => 'string',
            'booking_date' => 'required|date',
            'time_slot' => ['required', 'regex:/^\d{2}:\d{2}$/'],
        ]);

        $apt = $this->booking->createWebBooking(
            $data['service_id'],
            $data['extra_service_ids'] ?? [],
            Carbon::parse($data['booking_date']),
            $data['time_slot']
        );

        $presented = AppointmentPresenter::toArray($apt);
        $serviceIds = array_column($presented['services'], 'id');

        app()->terminating(function () use ($presented, $serviceIds) {
            $this->broadcast->broadcastAppointmentCreated([
                'type' => 'appointment_created',
                'id' => $presented['id'],
                'service_id' => $presented['service_id'],
                'service_ids' => $serviceIds,
                'booking_date' => $presented['booking_date'],
                'time_slot' => $presented['time_slot'],
                'confirmation_code' => $presented['confirmation_code'],
                'source' => $presented['source'],
            ]);
        });

        return PublicJsonResponse::fresh([
            'confirmation_code' => $presented['confirmation_code'],
            'booking_date' => $presented['booking_date'],
            'time_slot' => $presented['time_slot'],
            'service_id' => $presented['service_id'],
            'service_ids' => $serviceIds,
        ]);
    }
}
