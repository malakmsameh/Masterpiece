<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FastingSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FastingController extends Controller
{
    public function showSchedule(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'schedule' => $user->fastingSchedules()->where('is_active', true)->latest()->first(),
            'active_session' => $user->fastingSessions()->with('schedule:id,name,fasting_hours,eating_hours')
                ->where('status', 'active')->latest('started_at')->first(),
        ]);
    }

    public function saveSchedule(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:100'], 'fasting_hours' => ['required', 'integer', 'between:1,23'], 'eating_hours' => ['required', 'integer', 'between:1,23'], 'eating_start_time' => ['nullable', 'date_format:H:i']]);
        if ($data['fasting_hours'] + $data['eating_hours'] !== 24) return response()->json(['message' => 'Fasting and eating hours must add up to 24.'], 422);
        $request->user()->fastingSchedules()->where('is_active', true)->update(['is_active' => false]);
        $schedule = $request->user()->fastingSchedules()->create($data + ['is_active' => true]);
        return response()->json(['schedule' => $schedule]);
    }

    public function sessions(Request $request): JsonResponse
    {
        $data = $request->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        $query = $request->user()->fastingSessions()->with('schedule:id,name,fasting_hours,eating_hours');
        if (isset($data['from'])) $query->whereDate('started_at', '>=', $data['from']);
        if (isset($data['to'])) $query->whereDate('started_at', '<=', $data['to']);
        return response()->json(['sessions' => $query->latest('started_at')->get()]);
    }

    public function start(Request $request): JsonResponse
    {
        if ($request->user()->fastingSessions()->where('status', 'active')->exists()) return response()->json(['message' => 'A fasting session is already active.'], 409);
        $schedule = $request->user()->fastingSchedules()->where('is_active', true)->latest()->first();
        $session = $request->user()->fastingSessions()->create(['fasting_schedule_id' => $schedule?->id, 'started_at' => now(), 'status' => 'active']);
        return response()->json(['session' => $session], 201);
    }

    public function finish(Request $request, FastingSession $session): JsonResponse
    {
        abort_unless($session->user_id === $request->user()->id, 404);
        if ($session->status !== 'active') return response()->json(['message' => 'This session is no longer active.'], 409);
        $session->update(['ended_at' => now(), 'status' => 'completed']);
        return response()->json(['session' => $session->fresh()]);
    }
}
