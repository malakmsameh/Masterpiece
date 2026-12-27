<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WaterLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WaterLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        $query = $request->user()->waterLogs();
        if (isset($data['from'])) $query->whereDate('logged_at', '>=', $data['from']);
        if (isset($data['to'])) $query->whereDate('logged_at', '<=', $data['to']);
        $logs = $query->orderBy('logged_at')->get(['id', 'amount_ml', 'logged_at']);
        return response()->json(['logs' => $logs, 'daily_totals' => $logs->groupBy(fn ($log) => $log->logged_at->toDateString())->map(fn ($items) => $items->sum('amount_ml'))]);
    }

    public function replaceToday(Request $request): JsonResponse
    {
        $data = $request->validate(['amount_ml' => ['required', 'integer', 'min:0', 'max:20000']]);
        $user = $request->user();
        $user->waterLogs()->whereDate('logged_at', today())->delete();
        $log = $data['amount_ml'] > 0 ? $user->waterLogs()->create(['amount_ml' => $data['amount_ml'], 'logged_at' => now()]) : null;
        return response()->json(['log' => $log, 'amount_ml' => $data['amount_ml']]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['amount_ml' => ['required', 'integer', 'min:1', 'max:5000'], 'logged_at' => ['sometimes', 'date']]);
        $log = $request->user()->waterLogs()->create($data + ['logged_at' => now()]);
        return response()->json(['log' => $log], 201);
    }

    public function destroy(Request $request, WaterLog $waterLog): JsonResponse
    {
        abort_unless($waterLog->user_id === $request->user()->id, 404);
        $waterLog->delete();
        return response()->json(['message' => 'Water log deleted.']);
    }
}
