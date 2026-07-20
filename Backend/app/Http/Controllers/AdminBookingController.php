<?php

namespace App\Http\Controllers;

use App\Services\BookingService;
use App\Support\AppointmentPresenter;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminBookingController extends Controller
{
    public function __construct(private readonly BookingService $booking) {}

    public function index(Request $request): JsonResponse
    {
        $result = $this->booking->listAppointments([
            'booking_date' => $request->query('booking_date'),
            'date_from' => $request->query('date_from'),
            'date_to' => $request->query('date_to'),
            'since' => $request->query('since'),
            'code' => $request->query('code'),
            'offset' => (int) $request->query('offset', 0),
            'limit' => (int) $request->query('limit', 25),
        ]);

        return response()->json([
            'items' => collect($result['items'])->map(fn ($a) => AppointmentPresenter::toArray($a))->all(),
            'total' => $result['total'],
            'confirmed_count' => $result['confirmed'],
            'cancelled_count' => $result['cancelled'],
        ]);
    }

    public function newCount(Request $request): JsonResponse
    {
        $since = $request->validate(['since' => 'required|date'])['since'];

        return response()->json(['count' => $this->booking->countSince(Carbon::parse($since))]);
    }

    public function patch(string $appointmentId, Request $request): JsonResponse
    {
        $data = $request->validate(['status' => 'nullable|string']);
        if (($data['status'] ?? null) !== 'cancelled') {
            return response()->json(['detail' => 'Only cancellation is supported'], 400);
        }

        $apt = $this->booking->cancelAppointment($appointmentId);

        return response()->json(AppointmentPresenter::toArray($apt));
    }
}
