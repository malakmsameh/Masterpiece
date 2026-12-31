<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MealPlan;
use App\Models\PlannedMeal;
use App\Models\Recipe;
use App\Services\RecipeNutrition;
use App\Services\RecipeTranslationService;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class MealPlanController extends Controller
{
    public function index(Request $request, RecipeTranslationService $presenter): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $page = $request->user()->mealPlans()->with(['meals.recipe', 'meals.mealType'])->latest('start_date')->paginate(10);
        $page->getCollection()->transform(fn (MealPlan $plan) => $this->localizedPlan($plan, $locale, $presenter));

        return response()->json($page);
    }

    public function store(Request $request, RecipeTranslationService $presenter): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $data = $this->validated($request);
        $meals = $data['meals'] ?? [];
        $this->assertRecipesAvailable($meals, $locale);
        unset($data['meals']);
        $plan = DB::transaction(function () use ($request, $data, $meals) {
            $plan = $request->user()->mealPlans()->create($data);
            $plan->meals()->createMany($meals);
            return $plan;
        });
        return response()->json(['meal_plan' => $this->localizedPlan($plan->fresh()->load(['meals.recipe', 'meals.mealType']), $locale, $presenter)], 201);
    }

    public function show(Request $request, MealPlan $mealPlan, RecipeTranslationService $presenter): JsonResponse
    {
        abort_unless($mealPlan->user_id === $request->user()->id, 404);
        return response()->json(['meal_plan' => $this->localizedPlan($mealPlan->load(['meals.recipe', 'meals.mealType']), RecipeLocale::fromRequest($request), $presenter)]);
    }

    public function update(Request $request, MealPlan $mealPlan, RecipeTranslationService $presenter): JsonResponse
    {
        abort_unless($mealPlan->user_id === $request->user()->id, 404);
        $locale = RecipeLocale::fromRequest($request);
        $data = $this->validated($request, true);
        $meals = $data['meals'] ?? null;
        if ($meals !== null) $this->assertRecipesAvailable($meals, $locale);
        unset($data['meals']);
        DB::transaction(function () use ($mealPlan, $data, $meals) {
            $mealPlan = MealPlan::query()->whereKey($mealPlan->id)->lockForUpdate()->firstOrFail();
            $start = Carbon::parse($data['start_date'] ?? $mealPlan->start_date)->toDateString();
            $end = Carbon::parse($data['end_date'] ?? $mealPlan->end_date)->toDateString();
            if ($end < $start) {
                throw ValidationException::withMessages(['end_date' => 'The end date must be on or after the start date.']);
            }
            if ($meals === null) {
                if ($mealPlan->meals()->where(fn ($query) => $query->whereDate('scheduled_date', '<', $start)
                    ->orWhereDate('scheduled_date', '>', $end))->exists()) {
                    throw ValidationException::withMessages(['meals' => 'Move or remove meals outside the updated plan dates.']);
                }
            } else {
                foreach ($meals as $index => $meal) {
                    $date = Carbon::parse($meal['scheduled_date'])->toDateString();
                    if ($date < $start || $date > $end) {
                        throw ValidationException::withMessages(["meals.$index.scheduled_date" => 'The meal date must fall within the plan.']);
                    }
                }
            }
            $mealPlan->update($data);
            if ($meals !== null) {
                $mealPlan->meals()->delete();
                $mealPlan->meals()->createMany($meals);
            }
        });
        return response()->json(['meal_plan' => $this->localizedPlan($mealPlan->fresh()->load(['meals.recipe', 'meals.mealType']), $locale, $presenter)]);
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
            'end_date' => $partial ? ['sometimes', 'date'] : ['required', 'date', 'after_or_equal:start_date'],
            'daily_calorie_target' => ['sometimes', 'nullable', 'integer', 'min:500', 'max:10000'],
            'status' => ['sometimes', Rule::in(['active', 'archived'])],
            'meals' => ['sometimes', 'array', 'max:100'],
            'meals.*.recipe_id' => ['nullable', 'integer', 'exists:recipes,id'],
            'meals.*.meal_type_id' => ['nullable', 'integer', 'exists:meal_types,id'],
            'meals.*.scheduled_date' => $partial ? ['required', 'date'] : ['required', 'date', 'after_or_equal:start_date', 'before_or_equal:end_date'],
            'meals.*.servings' => ['sometimes', 'numeric', 'min:0.25', 'max:100'],
            'meals.*.custom_meal_name' => ['nullable', 'string', 'max:200'],
            'meals.*.custom_calories' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'meals.*.custom_protein' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'meals.*.custom_carbs' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'meals.*.custom_fat' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'meals.*.notes' => ['nullable', 'string', 'max:2000'],
        ]);
    }

    private function assertRecipesAvailable(array $meals, string $locale): void
    {
        foreach ($meals as $meal) {
            if (! isset($meal['recipe_id'])) continue;
            $available = Recipe::query()->whereKey($meal['recipe_id'])->where('status', 'published')
                ->whereHas('translations', fn ($translations) => $translations->where('locale', $locale)->where('status', 'approved'))
                ->exists();
            if (! $available) abort(422, 'A selected recipe is not available in the chosen language.');
        }
    }

    private function localizedPlan(MealPlan $plan, string $locale, RecipeTranslationService $presenter): array
    {
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $nutrition = app(RecipeNutrition::class);
        $payload = $plan->toArray();
        $payload['meals'] = $plan->meals->map(function ($meal) use ($locale, $nameField, $presenter, $nutrition): array {
            $row = $meal->toArray();
            $row['portion_nutrition'] = null;
            $recipe = $meal->recipe;
            $translation = $recipe?->translations()->where('locale', $locale)->where('status', 'approved')->with('ingredientUnits')->first();
            if ($recipe && $translation && $recipe->status === 'published') {
                $recipe->load(['category', 'ingredients.ingredient', 'tags', 'mealTypes', 'dietaryPreferences']);
                $row['recipe'] = $presenter->publicPayload($recipe, $translation);
                if ($recipe->servings > 0 && $meal->servings >= 0.25 && $meal->servings <= 100) {
                    $row['portion_nutrition'] = $nutrition->calculate($recipe, $meal->servings)['portion'];
                }
            } else {
                $row['recipe'] = null;
            }
            $row['meal_type'] = $meal->mealType ? ['id' => $meal->mealType->id, 'name' => $meal->mealType->{$nameField}, 'locale' => $locale] : null;

            return $row;
        })->values()->all();

        return $payload;
    }
}
