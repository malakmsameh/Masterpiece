<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiGenerationUsage;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class AiUsageController extends Controller
{
    public function index(): JsonResponse
    {
        $since = now()->subDays(29)->startOfDay();
        $base = AiGenerationUsage::query()->where('created_at', '>=', $since);
        $totals = (clone $base)->selectRaw('COUNT(*) as requests, SUM(status = ?) as successful, SUM(status = ?) as failed, SUM(prompt_tokens) as prompt_tokens, SUM(completion_tokens) as completion_tokens, SUM(total_tokens) as total_tokens, SUM(estimated_cost) as estimated_cost', ['success', 'failure'])->first();
        $byMode = (clone $base)->select('mode', DB::raw('COUNT(*) as requests'), DB::raw("SUM(status = 'success') as successful"), DB::raw('SUM(total_tokens) as total_tokens'), DB::raw('SUM(estimated_cost) as estimated_cost'))->groupBy('mode')->orderBy('mode')->get();

        return response()->json([
            'period_start' => $since->toDateString(), 'period_end' => now()->toDateString(),
            'totals' => [
                'requests' => (int) ($totals->requests ?? 0), 'successful' => (int) ($totals->successful ?? 0), 'failed' => (int) ($totals->failed ?? 0),
                'prompt_tokens' => (int) ($totals->prompt_tokens ?? 0), 'completion_tokens' => (int) ($totals->completion_tokens ?? 0),
                'total_tokens' => (int) ($totals->total_tokens ?? 0), 'estimated_cost' => $totals->estimated_cost === null ? null : (float) $totals->estimated_cost,
            ],
            'by_mode' => $byMode,
            'cost_note' => 'Estimated cost is available only when verified per-token pricing is configured and token counts are returned by Groq.',
        ]);
    }
}
