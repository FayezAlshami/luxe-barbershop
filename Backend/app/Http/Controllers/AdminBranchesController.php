<?php

namespace App\Http\Controllers;

use App\Services\BranchHoursService;
use App\Services\BranchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AdminBranchesController extends Controller
{
    public function __construct(
        private readonly BranchService $branches,
        private readonly BranchHoursService $hours,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json($this->branches->adminList());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slug' => 'required|string|max:64',
            'name' => 'required|string|max:128',
            'address' => 'required|string',
            'city' => 'required|string|max:128',
            'map_url' => 'nullable|string|max:512',
            'hero_image_path' => 'nullable|string|max:512',
            'phone_1' => 'nullable|string|max:32',
            'phone_1_type' => 'nullable|in:mobile,landline',
            'phone_2' => 'nullable|string|max:32',
            'phone_2_type' => 'nullable|in:mobile,landline',
            'whatsapp_slot' => 'nullable|in:1,2',
            'footer_primary_slot' => 'nullable|in:1,2',
            'is_active' => 'nullable|boolean',
            'sort_order' => 'nullable|integer',
        ]);

        $branch = $this->branches->create($data);

        return response()->json($this->branches->toAdmin($branch), 201);
    }

    public function patch(string $branchId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'slug' => 'sometimes|string|max:64',
            'name' => 'sometimes|string|max:128',
            'address' => 'sometimes|string',
            'city' => 'sometimes|string|max:128',
            'map_url' => 'nullable|string|max:512',
            'hero_image_path' => 'nullable|string|max:512',
            'phone_1' => 'nullable|string|max:32',
            'phone_1_type' => 'nullable|in:mobile,landline',
            'phone_2' => 'nullable|string|max:32',
            'phone_2_type' => 'nullable|in:mobile,landline',
            'whatsapp_slot' => 'nullable|in:1,2',
            'footer_primary_slot' => 'nullable|in:1,2',
            'is_active' => 'nullable|boolean',
            'sort_order' => 'nullable|integer',
        ]);

        $branch = $this->branches->update($branchId, $data);

        return response()->json($this->branches->toAdmin($branch));
    }

    public function destroy(string $branchId): Response
    {
        $this->branches->delete($branchId);

        return response()->noContent();
    }

    public function updateHours(string $branchId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'days' => 'required|array|min:1|max:7',
            'days.*.day_of_week' => 'required|integer|min:0|max:6',
            'days.*.opens_at' => 'nullable|string',
            'days.*.closes_at' => 'nullable|string',
            'days.*.is_closed' => 'nullable|boolean',
        ]);

        $this->hours->setWeeklyHours($branchId, $data['days']);
        $branch = $this->branches->findOrFail($branchId);

        return response()->json([
            'operating_hours' => array_values($this->hours->getWeeklyHours($branchId)),
            'hours_display' => $this->hours->formatDisplayHours($branchId),
            'branch' => $this->branches->toAdmin($branch),
        ]);
    }

    public function uploadHeroImage(string $branchId, Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file']);
        $branch = $this->branches->uploadHeroImage($branchId, $request->file('file'));

        return response()->json($this->branches->toAdmin($branch));
    }

    public function deleteHeroImage(string $branchId): JsonResponse
    {
        $branch = $this->branches->deleteHeroImage($branchId);

        return response()->json($this->branches->toAdmin($branch));
    }
}
