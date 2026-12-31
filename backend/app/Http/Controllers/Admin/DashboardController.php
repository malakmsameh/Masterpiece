<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Services\EngagementReport;
use App\Services\WeeklyPlannerAccess;

class DashboardController extends Controller
{
    public function engagement(Request $request, EngagementReport $report, WeeklyPlannerAccess $access): JsonResponse
    {
        $data = $request->validate(['days' => ['nullable', 'integer', 'in:7,30']]);
        return response()->json($report->build((int) ($data['days'] ?? 7),$access))->header('Cache-Control','private, no-store');
    }

    public function index(): JsonResponse
    {
        $start = now()->subDays(6)->startOfDay();
        $daily = Recipe::query()->where('created_at', '>=', $start)
            ->selectRaw('DATE(created_at) as day, COUNT(*) as total')
            ->groupBy('day')->pluck('total', 'day');
        $days = collect(range(6, 0))->map(fn (int $ago) => now()->subDays($ago)->toDateString());

        return response()->json([
            'stats' => [
                'categories_count' => Category::count(),
                'ingredients_count' => Ingredient::count(),
                'recipes_count' => Recipe::count(),
                'published_recipes_count' => Recipe::where('status', 'published')->count(),
                'draft_recipes_count' => Recipe::where('status', 'draft')->count(),
                'users_count' => User::count(),
            ],
            'recent_recipes' => Recipe::with('category')
                ->orderByDesc('id')
                ->limit(3)->get(),
            'charts' => [
                'recipes_by_status' => Recipe::query()->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->get(),
                'recipes_by_category' => Category::query()->select(['id', 'name', 'name_ar'])->withCount('recipes')->orderByDesc('recipes_count')->limit(6)->get(),
                'recipes_by_day' => $days->map(fn (string $day) => ['day' => $day, 'total' => (int) ($daily[$day] ?? 0)]),
            ],
        ]);
    }
}
