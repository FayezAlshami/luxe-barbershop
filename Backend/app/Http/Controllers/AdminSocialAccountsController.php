<?php

namespace App\Http\Controllers;

use App\Services\SocialAccountService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AdminSocialAccountsController extends Controller
{
    public function __construct(private readonly SocialAccountService $socialAccounts) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->socialAccounts->adminList($request->query('branch_id')));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'nullable|uuid',
            'platform' => 'required|string|max:32',
            'url' => 'required|string|max:512',
            'username' => 'nullable|string|max:128',
            'label' => 'nullable|string|max:128',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
        ]);

        $account = $this->socialAccounts->create($data);

        return response()->json($this->socialAccounts->toAdmin($account), 201);
    }

    public function patch(string $accountId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => 'nullable|uuid',
            'platform' => 'sometimes|string|max:32',
            'url' => 'sometimes|string|max:512',
            'username' => 'nullable|string|max:128',
            'label' => 'nullable|string|max:128',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
        ]);

        $account = $this->socialAccounts->update($accountId, $data);

        return response()->json($this->socialAccounts->toAdmin($account));
    }

    public function destroy(string $accountId): Response
    {
        $this->socialAccounts->delete($accountId);

        return response()->noContent();
    }

    public function reorder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ordered_ids' => 'required|array|min:1',
            'ordered_ids.*' => 'required|uuid',
        ]);

        $this->socialAccounts->reorder($data['ordered_ids']);

        return response()->json(['ok' => true]);
    }
}
