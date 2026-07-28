<?php

namespace App\Http\Controllers;

use App\Models\BranchClosedDay;
use App\Services\BookingAvailabilityService;
use App\Services\BranchService;
use App\Support\ContentCacheInvalidator;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AdminClosedDaysController extends Controller
{
    public function __construct(
        private readonly BookingAvailabilityService $availability,
        private readonly BranchService $branches,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $from = $request->query('from') ? Carbon::parse($request->query('from')) : Carbon::today();
        $to = $request->query('to') ? Carbon::parse($request->query('to')) : $from->copy()->addDays(60);
        $branch = $this->branches->getBookingBranch();

        $items = BranchClosedDay::where('branch_id', $branch->id)
            ->whereBetween('closed_date', [$from->toDateString(), $to->toDateString()])
            ->orderBy('closed_date')
            ->get()
            ->map(fn (BranchClosedDay $d) => [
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

        $branch = $this->branches->getBookingBranch();

        $day = BranchClosedDay::firstOrNew([
            'branch_id' => $branch->id,
            'closed_date' => $data['closed_date'],
        ]);
        if (! $day->exists) {
            $day->id = (string) \Illuminate\Support\Str::uuid();
            $day->created_at = now('UTC');
        }
        $day->label = $data['label'] ?? '';
        $day->save();
        ContentCacheInvalidator::closedDaysChanged();

        return response()->json([
            'closed_date' => $day->closed_date->toDateString(),
            'label' => $day->label,
            'created_at' => $day->created_at?->toIso8601String(),
        ], 201);
    }

    public function destroy(string $closedDate): Response
    {
        $branch = $this->branches->getBookingBranch();
        $deleted = BranchClosedDay::where('branch_id', $branch->id)
            ->where('closed_date', $closedDate)
            ->delete();

        if (! $deleted) {
            abort(404);
        }
        ContentCacheInvalidator::closedDaysChanged();

        return response()->noContent();
    }
}
