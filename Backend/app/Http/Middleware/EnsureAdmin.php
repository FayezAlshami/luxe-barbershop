<?php

namespace App\Http\Middleware;

use App\Models\AdminUser;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user || $user->role !== AdminUser::ROLE_ADMIN) {
            return response()->json(['detail' => 'Admin access required'], 403);
        }

        return $next($request);
    }
}
