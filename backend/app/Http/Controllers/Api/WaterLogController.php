<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WaterLog;
use App\Support\TrackerDateRange;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WaterLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $zone = TrackerDateRange::zone($request);
        $logs = TrackerDateRange::apply($request->user()->waterLogs(), $request, 'logged_at')
            ->orderBy('logged_at')->get(['id', 'amount_ml', 'logged_at']);
        return response()->json(['logs' => $logs, 'daily_totals' => $logs->groupBy(fn ($log) =>
            $log->logged_at->copy()->setTimezone($zone)->toDateString())->map(fn ($items) => $items->sum('amount_ml'))]);

    }

    public function replaceToday(Request $request): JsonResponse
    {
        $data = $request->validate(['amount_ml' => ['required', 'integer', 'min:0', 'max:20000']]);
        $user = $request->user();
        $zone = TrackerDateRange::zone($request);
        $day = CarbonImmutable::now($zone)->startOfDay();
        $log = DB::transaction(function () use ($user, $day, $data) {
            $user->newQuery()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $user->waterLogs()->where('logged_at', '>=', $day->utc()->toDateTimeString())
                ->where('logged_at', '<', $day->addDay()->utc()->toDateTimeString())->delete();
            return $data['amount_ml'] > 0 ? $user->waterLogs()->create(['amount_ml' => $data['amount_ml'], 'logged_at' => now()]) : null;
        });
        return response()->json(['log' => $log, 'amount_ml' => $data['amount_ml']]);

    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['amount_ml' => ['required', 'integer', 'min:1', 'max:5000'], 'logged_at' => ['sometimes', 'date']]);
        $zone = TrackerDateRange::zone($request);
        $when = isset($data['logged_at']) ? CarbonImmutable::parse($data['logged_at'], $zone) : CarbonImmutable::now($zone);
        if ($when->setTimezone($zone)->toDateString() > CarbonImmutable::now($zone)->toDateString()) {
            throw ValidationException::withMessages(['logged_at' => 'Choose today or an earlier date.']);
        }
        $user = $request->user();
        $log = DB::transaction(function () use ($user, $data, $when, $zone) {
            $user->newQuery()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $day = $when->setTimezone($zone)->startOfDay();
            $total = $user->waterLogs()->where('logged_at', '>=', $day->utc()->toDateTimeString())
                ->where('logged_at', '<', $day->addDay()->utc()->toDateTimeString())->sum('amount_ml');
            if ($total + $data['amount_ml'] > 20000) {
                throw ValidationException::withMessages(['amount_ml' => 'Daily logged water is limited to 20,000 ml.']);
            }
            return $user->waterLogs()->create(['amount_ml' => $data['amount_ml'], 'logged_at' => $when->utc()->toDateTimeString()]);
        });
        return response()->json(['log' => $log], 201);

    }

    public function destroy(Request $request, WaterLog $waterLog): JsonResponse
    {
        abort_unless($waterLog->user_id === $request->user()->id, 404);
        $waterLog->delete();
        return response()->json(['message' => 'Water log deleted.']);
    }
}
