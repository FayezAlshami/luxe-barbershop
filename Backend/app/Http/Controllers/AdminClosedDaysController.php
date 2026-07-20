<?php

namespace App\Http\Controllers;

use App\Models\ClosedDay;
use App\Services\ClosedDayService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AdminClosedDaysController extends Controller
{
    public function __construct(private readonly ClosedDayService $closedDays) {}

    public function index(Request $request): JsonResponse
    {
        $from = $request->query('from') ? Carbon::parse($request->query('from')) : null;
        $to = $request->query('to') ? Carbon::parse($request->query('to')) : null;
        $items = $this->closedDays->listBetween($from, $to)->map(fn ($d) => [
            'closed_date' => $d->closed_date->toDateString(),
            'label' => $d->label,
            'created_at' => $d->created_at?->toIso8601String(),
        ]);

        return response()->json(['items' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'closed_date' => 'required|date',
            'label' => 'nullable|string|max:128',
        ]);

        $day = ClosedDay::create([
            'closed_date' => $data['closed_date'],
            'label' => $data['label'] ?? '',
            'created_at' => now('UTC'),
        ]);

        return response()->json([
            'closed_date' => $day->closed_date->toDateString(),
            'label' => $day->label,
            'created_at' => $day->created_at?->toIso8601String(),
        ], 201);
    }

    public function destroy(string $closedDate): Response
    {
        $deleted = ClosedDay::where('closed_date', $closedDate)->delete();
        if (! $deleted) {
            abort(404);
        }

        return response()->noContent();
    }
}
