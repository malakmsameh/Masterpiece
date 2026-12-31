<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DailyCheckIn;
use App\Support\TrackerDateRange;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DailyCheckInController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $today = CarbonImmutable::now(TrackerDateRange::zone($request))->toDateString();
        $range = $request->validate([
            'from' => ['nullable', 'required_with:to', 'date_format:Y-m-d'],
            'to' => ['nullable', 'required_with:from', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);
        $from = $range['from'] ?? $today;
        $to = $range['to'] ?? $today;
        TrackerDateRange::ensureLimit(CarbonImmutable::parse($from), CarbonImmutable::parse($to));
        $rows = $request->user()->dailyCheckIns()->whereBetween('date', [$from, $to])->orderBy('date')->get();
        return response()->json(['entries' => $rows->map(fn ($row) => $this->present($row))])
            ->header('Cache-Control', 'no-store, private');
    }

    public function save(Request $request, string $date): JsonResponse
    {
        $this->validateDate($request, $date);
        $data = $request->validate([
            'mood' => ['present', 'nullable', 'in:good,okay,difficult'],
            'activity_minutes' => ['present', 'nullable', 'integer', 'between:0,1440'],
            'sleep_hours' => ['present', 'nullable', 'numeric', 'decimal:0,1', 'between:0,24'],
            'notes' => ['present', 'nullable', 'string', 'max:2000'],
        ]);
        // One private check-in per day; serialize concurrent saves by this user.
        $user = $request->user();
        $entry = DB::transaction(function () use ($user, $date, $data) {
            $user->newQuery()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            if (collect($data)->every(fn ($value) => $value === null || $value === '')) {
                $user->dailyCheckIns()->where('date', $date)->delete();
                return null;
            }
            return $user->dailyCheckIns()->updateOrCreate(['date' => $date], $data);
        });
        return response()->json(['entry' => $entry ? $this->present($entry) : null])
            ->header('Cache-Control', 'no-store, private');
    }

    public function destroy(Request $request, string $date): JsonResponse
    {
        $this->validateDate($request, $date);
        $request->user()->dailyCheckIns()->where('date', $date)->delete();
        return response()->json(['entry' => null])->header('Cache-Control', 'no-store, private');
    }

    private function validateDate(Request $request, string $date): void
    {
        $request->merge(['check_in_date' => $date]);
        $today = CarbonImmutable::now(TrackerDateRange::zone($request))->toDateString();
        $request->validate(['check_in_date' => ['required', 'date_format:Y-m-d', 'before_or_equal:'.$today, 'after_or_equal:1000-01-01']]);
    }

    private function present(DailyCheckIn $entry): array
    {
        return $entry->only(['date', 'mood', 'activity_minutes', 'sleep_hours', 'notes']);
    }
}
