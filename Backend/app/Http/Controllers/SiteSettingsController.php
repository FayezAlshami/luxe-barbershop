<?php

namespace App\Http\Controllers;

use App\Services\SiteSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiteSettingsController extends Controller
{
    public function __construct(private readonly SiteSettingsService $settings) {}

    public function publicSettings(): JsonResponse
    {
        return response()->json($this->settings->getAll());
    }

    public function adminSettings(): JsonResponse
    {
        return response()->json($this->settings->getAll());
    }

    public function uploadLogo(Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file']);
        $this->settings->uploadLogo($request->file('file'));

        return response()->json($this->settings->getAll());
    }

    public function deleteLogo(): JsonResponse
    {
        $this->settings->deleteLogo();

        return response()->json($this->settings->getAll());
    }

    public function brandWordmark(Request $request): JsonResponse
    {
        $data = $request->validate(['text' => 'required|string|max:512']);
        $this->settings->setBrandWordmark($data['text']);

        return response()->json($this->settings->getAll());
    }

    public function getBranchContact(string $branchId): JsonResponse
    {
        return response()->json($this->settings->getBranchContact($branchId));
    }

    public function setBranchContact(string $branchId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone_1' => 'nullable|string',
            'phone_1_type' => 'nullable|in:mobile,landline',
            'phone_2' => 'nullable|string',
            'phone_2_type' => 'nullable|in:mobile,landline',
            'whatsapp_slot' => 'nullable|in:1,2',
            'footer_primary_slot' => 'nullable|in:1,2',
        ]);
        $this->settings->setBranchContact($branchId, $data);

        return response()->json($this->settings->getAll());
    }

    public function setBranchHours(string $branchId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'en' => 'nullable|string|max:512',
            'ar' => 'nullable|string|max:512',
            'fr' => 'nullable|string|max:512',
            'nl' => 'nullable|string|max:512',
            'tr' => 'nullable|string|max:512',
        ]);
        $this->settings->setBranchHours($branchId, $data);

        return response()->json($this->settings->getAll());
    }

    public function setBranchSocial(string $branchId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'instagram' => 'nullable|string|max:512',
            'facebook' => 'nullable|string|max:512',
        ]);
        $this->settings->setBranchSocial($branchId, $data);

        return response()->json($this->settings->getAll());
    }

    public function uploadBranchSection(string $branchId, Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file']);
        $this->settings->uploadBranchSection($branchId, $request->file('file'));

        return response()->json($this->settings->getAll());
    }

    public function deleteBranchSection(string $branchId): JsonResponse
    {
        $this->settings->deleteBranchSection($branchId);

        return response()->json($this->settings->getAll());
    }
}
