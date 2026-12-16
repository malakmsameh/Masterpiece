<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json(['message' => 'An authenticated user account is required.'], 403);
        }

        if ($user->status === 'inactive') {
            return response()->json(['message' => 'This user account is inactive.'], 403);
        }

        return $next($request);
    }
}
