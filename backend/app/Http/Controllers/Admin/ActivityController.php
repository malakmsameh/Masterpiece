<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ActivityController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $activities = $request->user()->activities()
            ->where('created_at', '>=', now()->subDays(7)->startOfDay())
            ->latest()
            ->limit(7)
            ->get(['id', 'action', 'subject_type', 'subject_id', 'description', 'created_at']);

        return response()->json(['activities' => $activities]);
    }
}
