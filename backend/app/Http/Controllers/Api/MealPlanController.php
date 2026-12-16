<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MealPlan;
use App\Models\PlannedMeal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MealPlanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json($request->user()->mealPlans()->with(['meals.recipe:id,title,title_ar,image,calories_per_serving', 'meals.mealType:id,name,name_ar'])->latest('start_date')->paginate(10));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $meals = $data['meals'] ?? [];
        unset($data['meals']);
        $plan = $request->user()->mealPlans()->create($data);
        foreach ($meals as $meal) $plan->meals()->create($meal);
        return response()->json(['meal_plan' => $plan->load(['meals.recipe', 'meals.mealType'])], 201);
    }

    public function show(Request $request, MealPlan $mealPlan): JsonResponse
    {
        abort_unless($mealPlan->user_id === $request->user()->id, 404);
        return response()->json(['meal_plan' => $mealPlan->load(['meals.recipe', 'meals.mealType'])]);
    }

    public function update(Request $request, MealPlan $mealPlan): JsonResponse
    {
        abort_unless($mealPlan->user_id === $request->user()->id, 404);
        $data = $this->validated($request, true);
        $meals = $data['meals'] ?? null;
        unset($data['meals']);
        $mealPlan->update($data);
        if ($meals !== null) {
            $mealPlan->meals()->delete();
            foreach ($meals as $meal) $mealPlan->meals()->create($meal);
        }
        return response()->json(['meal_plan' => $mealPlan->fresh()->load(['meals.recipe', 'meals.mealType'])]);
    }

    public function destroy(Request $request, MealPlan $mealPlan): JsonResponse
    {
        abort_unless($mealPlan->user_id === $request->user()->id, 404);
        $mealPlan->delete();
        return response()->json(['message' => 'Meal plan deleted.']);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';
        return $request->validate([
            'title' => [$required, 'string', 'max:150'],
            'plan_type' => [$required, Rule::in(['daily', 'weekly'])],
            'start_date' => [$required, 'date'],
            'end_date' => [$required, 'date', 'after_or_equal:start_date'],
            'daily_calorie_target' => ['sometimes', 'nullable', 'integer', 'min:500', 'max:10000'],
            'status' => ['sometimes', Rule::in(['active', 'archived'])],
            'meals' => ['sometimes', 'array', 'max:100'],
            'meals.*.recipe_id' => ['nullable', 'integer', 'exists:recipes,id'],
            'meals.*.meal_type_id' => ['nullable', 'integer', 'exists:meal_types,id'],
            'meals.*.scheduled_date' => ['required_with:meals', 'date', 'after_or_equal:start_date', 'before_or_equal:end_date'],
            'meals.*.servings' => ['sometimes', 'numeric', 'min:0.25', 'max:100'],
            'meals.*.custom_meal_name' => ['nullable', 'string', 'max:200'],
            'meals.*.custom_calories' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'meals.*.custom_protein' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'meals.*.custom_carbs' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'meals.*.custom_fat' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'meals.*.notes' => ['nullable', 'string', 'max:2000'],
        ]);
    }
}
