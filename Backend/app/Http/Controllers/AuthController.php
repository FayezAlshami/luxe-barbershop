<?php

namespace App\Http\Controllers;

use App\Models\AdminUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $username = strtolower(trim($data['username']));
        $user = AdminUser::where('username', $username)->first();

        if (! $user || ! Hash::check($data['password'], $user->password_hash)) {
            return response()->json(['detail' => 'Invalid credentials'], 401);
        }

        $token = $user->createToken('admin')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type' => 'bearer',
            'role' => $user->role,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'id' => $user->id,
            'username' => $user->username,
            'role' => $user->role,
        ]);
    }
}
