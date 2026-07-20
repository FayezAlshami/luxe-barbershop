<?php

namespace App\Http\Controllers;

use App\Models\AdminUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminUsersController extends Controller
{
    public function index(): JsonResponse
    {
        $users = AdminUser::orderBy('id')->get()->map(fn ($u) => [
            'id' => $u->id,
            'username' => $u->username,
            'role' => $u->role,
        ]);

        return response()->json($users);
    }

    public function update(int $userId, Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => 'nullable|string|min:1|max:64',
            'password' => 'nullable|string|min:6|max:128',
        ]);

        if (empty($data['username']) && empty($data['password'])) {
            return response()->json(['detail' => 'At least one field required'], 422);
        }

        $user = AdminUser::findOrFail($userId);
        if ($user->role !== AdminUser::ROLE_STAFF) {
            return response()->json(['detail' => 'Only staff users can be edited'], 403);
        }

        if (! empty($data['username'])) {
            $username = strtolower(trim($data['username']));
            if (AdminUser::where('username', $username)->where('id', '!=', $userId)->exists()) {
                return response()->json(['detail' => 'Username already taken'], 409);
            }
            $user->username = $username;
        }
        if (! empty($data['password'])) {
            $user->password_hash = Hash::make($data['password']);
        }
        $user->save();

        return response()->json([
            'id' => $user->id,
            'username' => $user->username,
            'role' => $user->role,
        ]);
    }
}
