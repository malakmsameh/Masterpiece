<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\AdminActivityLog;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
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
            'activities' => $request->user()->activities()->where('created_at', '>=', now()->subDays(7))
                ->latest()->limit(7)->get(['id', 'action', 'subject_type', 'subject_id', 'description', 'created_at']),
        ]);
    }

    public function exportActivity(Request $request): JsonResponse
    {
        $activities = $request->user()->activities()
            ->where('created_at', '>=', now()->subDays(7))
            ->latest()->get(['id', 'action', 'subject_type', 'subject_id', 'description', 'created_at']);

        return response()->json([
            'admin' => ['name' => $request->user()->name, 'email' => $request->user()->email],
            'from' => now()->subDays(7)->toIso8601String(),
            'to' => now()->toIso8601String(),
            'activities' => $activities,
        ]);
    }
}
