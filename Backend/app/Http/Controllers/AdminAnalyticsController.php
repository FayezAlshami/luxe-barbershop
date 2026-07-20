<?php

namespace App\Http\Controllers;

use App\Services\AnalyticsService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAnalyticsController extends Controller
{
    public function __construct(private readonly AnalyticsService $analytics) {}

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'date_from' => 'required|date',
            'date_to' => 'required|date',
        ]);

        return response()->json($this->analytics->compute(
            Carbon::parse($data['date_from']),
            Carbon::parse($data['date_to'])
        ));
    }
}
