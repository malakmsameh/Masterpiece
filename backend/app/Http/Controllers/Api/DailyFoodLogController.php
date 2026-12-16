<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DailyFoodLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DailyFoodLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate(['date' => ['nullable', 'date'], 'from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        $query = $request->user()->foodLogs()->with(['recipe:id,title,title_ar,calories_per_serving,protein_per_serving,carbs_per_serving,fat_per_serving', 'mealType:id,name,name_ar']);
        if (isset($filters['date'])) $query->whereDate('consumed_at', $filters['date']);
        if (isset($filters['from'])) $query->whereDate('consumed_at', '>=', $filters['from']);
        if (isset($filters['to'])) $query->whereDate('consumed_at', '<=', $filters['to']);
        return response()->json(['logs' => $query->orderByDesc('consumed_at')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(['log' => $request->user()->foodLogs()->create($this->validated($request))], 201);
    }

    public function update(Request $request, DailyFoodLog $foodLog): JsonResponse
    {
        abort_unless($foodLog->user_id === $request->user()->id, 404);
        $foodLog->update($this->validated($request, true));
        return response()->json(['log' => $foodLog->fresh()]);
    }

    public function destroy(Request $request, DailyFoodLog $foodLog): JsonResponse
    {
        abort_unless($foodLog->user_id === $request->user()->id, 404);
        $foodLog->delete();
        return response()->json(['message' => 'Food log deleted.']);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';
        return $request->validate([
            'recipe_id' => ['sometimes', 'nullable', 'integer', Rule::exists('recipes', 'id')->where('status', 'published')],
            'meal_type_id' => ['sometimes', 'nullable', 'integer', 'exists:meal_types,id'],
            'consumed_at' => [$required, 'date'], 'servings' => [$required, 'numeric', 'min:0.25', 'max:100'],
            'calories' => [$required, 'numeric', 'min:0', 'max:100000'], 'protein' => ['sometimes', 'numeric', 'min:0', 'max:10000'],
            'carbohydrates' => ['sometimes', 'numeric', 'min:0', 'max:10000'], 'fat' => ['sometimes', 'numeric', 'min:0', 'max:10000'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);
    }
}
