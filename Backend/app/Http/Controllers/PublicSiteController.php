<?php

namespace App\Http\Controllers;

use App\Services\AppointmentBroadcastService;
use App\Services\BookingService;
use App\Services\CatalogService;
use App\Services\ClosedDayService;
use App\Support\AppointmentPresenter;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSiteController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalog,
        private readonly BookingService $booking,
        private readonly ClosedDayService $closedDays,
        private readonly AppointmentBroadcastService $broadcast,
    ) {}

    public function services(): JsonResponse
    {
        return response()->json($this->catalog->publicList());
    }

    public function availability(Request $request): JsonResponse
    {
        $from = $request->query('from') ? Carbon::parse($request->query('from')) : null;
        $days = (int) $request->query('days', 14);
        $duration = (int) $request->query('duration', 30);

        return response()->json($this->booking->availabilityForRange($from, $days, $duration));
    }

    public function closedDays(Request $request): JsonResponse
    {
        $from = $request->query('from') ? Carbon::parse($request->query('from')) : Carbon::today();
        $days = (int) $request->query('days', 60);

        return response()->json(['dates' => $this->closedDays->publicDates($from, $days)]);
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

        $slot = $this->booking->nearestAvailable($data['service_id'], $extra, $from, $duration);
        if (! $slot) {
            return response()->json(['found' => false]);
        }

        return response()->json(['found' => true, ...$slot]);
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

        $serviceIds = array_column($apt->services_snapshot_json ?? [], 'id');

        app()->terminating(function () use ($apt, $serviceIds) {
            $this->broadcast->broadcastAppointmentCreated([
                'type' => 'appointment_created',
                'id' => $apt->id,
                'service_id' => $apt->service_id,
                'service_ids' => $serviceIds,
                'booking_date' => $apt->booking_date->toDateString(),
                'time_slot' => $apt->time_slot,
                'confirmation_code' => $apt->confirmation_code,
                'source' => $apt->source,
            ]);
        });

        return response()->json([
            'confirmation_code' => $apt->confirmation_code,
            'booking_date' => $apt->booking_date->toDateString(),
            'time_slot' => $apt->time_slot,
            'service_id' => $apt->service_id,
            'service_ids' => $serviceIds,
        ]);
    }
}
