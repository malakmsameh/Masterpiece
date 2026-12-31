<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DailyFoodLog;
use App\Models\Recipe;
use App\Services\RecipeNutrition;
use App\Services\RecipeTranslationService;
use App\Services\WeighedFoodLog;
use App\Support\RecipeLocale;
use App\Support\TrackerDateRange;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class DailyFoodLogController extends Controller
{
    public function index(Request $request, RecipeTranslationService $presenter): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $filters = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d', 'prohibits:from,to'],
            'from' => ['nullable', 'required_with:to', 'date_format:Y-m-d'],
            'to' => ['nullable', 'required_with:from', 'date_format:Y-m-d', 'after_or_equal:from'],
            'timezone' => ['nullable', 'timezone'],
        ]);
        $today = CarbonImmutable::now($filters['timezone'] ?? 'Asia/Amman')->toDateString();
        $from = CarbonImmutable::parse($filters['date'] ?? $filters['from'] ?? $today, 'UTC')->startOfDay();
        $to = CarbonImmutable::parse($filters['date'] ?? $filters['to'] ?? $today, 'UTC')->startOfDay();
        TrackerDateRange::ensureLimit($from, $to);

        // Food is grouped by the calendar day as entered, including legacy records.
        $logs = $request->user()->foodLogs()->with($this->logRelations(Schema::hasTable('daily_food_log_items'), $locale))
            ->where('consumed_at', '>=', $from->toDateTimeString())
            ->where('consumed_at', '<', $to->addDay()->toDateTimeString())
            ->orderByDesc('consumed_at')->orderByDesc('id')->get();
        $byDay = $logs->groupBy(fn (DailyFoodLog $log) => $log->consumed_at->toDateString());
        $days = [];
        for ($day = $from; $day->lessThanOrEqualTo($to); $day = $day->addDay()) {
            $date = $day->toDateString();
            $days[$date] = $this->summarizeDay($date, $byDay->get($date, collect()));
        }
        $todayTotals = $days[$today] ?? $this->summarizeDay($today, $request->user()->foodLogs()
            ->where('consumed_at', '>=', $today.' 00:00:00')
            ->where('consumed_at', '<', CarbonImmutable::parse($today, 'UTC')->addDay()->toDateTimeString())
            ->get(['calories', 'protein', 'carbohydrates', 'fat']));

        return response()->json([
            'logs' => $logs->map(fn (DailyFoodLog $log) => $this->localizedLog($log, $locale, $presenter)),
            'days' => array_values($days), 'today' => $today, 'today_totals' => $todayTotals,
        ]);
    }

    private function summarizeDay(string $date, $logs): array
    {
        $summary = ['date' => $date, 'count' => $logs->count()];
        foreach (['calories', 'protein', 'carbohydrates', 'fat'] as $field) {
            $summary[$field] = $logs->isEmpty() || $logs->contains(fn ($log) => $log->{$field} === null)
                ? null : round($logs->sum($field), 2);
        }

        return $summary;
    }

    public function preview(Request $request, WeighedFoodLog $weighed): JsonResponse
    {
        $rules = WeighedFoodLog::rules();
        $rules['items'][0] = 'required';
        $items = $request->validate($rules)['items'];
        abort_unless(Schema::hasTable('daily_food_log_items'), 503);
        return response()->json(['nutrition' => $weighed->calculate($items, RecipeLocale::fromRequest($request))['nutrition']]);
    }

    public function store(Request $request, RecipeTranslationService $presenter, RecipeNutrition $nutrition, WeighedFoodLog $weighed): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $data = $this->validated($request);
        $items = $data['items'] ?? null;
        unset($data['items']);
        $hasItems = Schema::hasTable('daily_food_log_items');
        abort_if($items !== null && ! $hasItems, 503, 'Weighed food logging is unavailable on this database.');
        $rows = [];
        if (isset($data['recipe_id'])) {
            $this->rejectItemsWithRecipe($items);
            $data = array_replace($data, $this->recipeTotals($data['recipe_id'], (float) $data['servings'], $locale, $nutrition));
        } elseif ($items !== null) {
            $result = $weighed->calculate($items, $locale);
            $rows = $result['items'];
            $data = array_replace($data, $result['nutrition']);
        } elseif (! isset($data['calories'])) {
            throw ValidationException::withMessages(['calories' => 'Calories are required for a manual entry.']);
        }
        $log = DB::transaction(function () use ($request, $data, $rows, $hasItems, $locale) {
            $log = $request->user()->foodLogs()->create($data);
            if ($rows !== []) $log->items()->createMany($rows);
            return $log->load($this->logRelations($hasItems, $locale));
        });
        return response()->json(['log' => $this->localizedLog($log, $locale, $presenter)], 201);
    }

    public function update(Request $request, DailyFoodLog $foodLog, RecipeTranslationService $presenter, RecipeNutrition $nutrition, WeighedFoodLog $weighed): JsonResponse
    {
        abort_unless($foodLog->user_id === $request->user()->id, 404);
        $locale = RecipeLocale::fromRequest($request);
        $data = $this->validated($request, true);
        $items = $data['items'] ?? null;
        unset($data['items']);
        $hasItems = Schema::hasTable('daily_food_log_items');
        abort_if($items !== null && ! $hasItems, 503, 'Weighed food logging is unavailable on this database.');
        $foodLog = DB::transaction(function () use ($foodLog, $data, $items, $locale, $nutrition, $weighed, $hasItems) {
            $log = DailyFoodLog::query()->lockForUpdate()->findOrFail($foodLog->id);
            $recipeId = array_key_exists('recipe_id', $data) ? $data['recipe_id'] : $log->recipe_id;
            if ($recipeId !== null) {
                $this->rejectItemsWithRecipe($items);
                $data = array_diff_key($data, array_flip(['calories', 'protein', 'carbohydrates', 'fat']));
                $servings = (float) ($data['servings'] ?? $log->servings);
                if ((int) $recipeId !== (int) $log->recipe_id || $servings !== $log->servings) {
                    $data = array_replace($data, $this->recipeTotals($recipeId, $servings, $locale, $nutrition));
                }
                if ($hasItems && $log->recipe_id === null) $log->items()->delete();
            } elseif ($items !== null) {
                $result = $weighed->calculate($items, $locale);
                $data = array_replace($data, $result['nutrition']);
                $log->items()->delete();
                $log->items()->createMany($result['items']);
            } elseif ($hasItems && $log->items()->exists()) {
                $data = array_diff_key($data, array_flip(['calories', 'protein', 'carbohydrates', 'fat']));
                if (isset($data['servings']) && (float) $data['servings'] !== $log->servings) {
                    throw ValidationException::withMessages(['items' => 'Submit the updated ingredient weights when changing portions.']);
                }
            } elseif ($log->recipe_id !== null) {
                foreach (['calories', 'protein', 'carbohydrates', 'fat'] as $key) {
                    if (! isset($data[$key])) {
                        throw ValidationException::withMessages([$key => 'Enter manual nutrition when removing the linked recipe.']);
                    }
                }
            }
            $log->update($data);
            return $log;
        });
        return response()->json(['log' => $this->localizedLog($foodLog->load($this->logRelations($hasItems, $locale)), $locale, $presenter)]);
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
        $data = $request->validate([
            'recipe_id' => ['sometimes', 'nullable', 'integer', Rule::exists('recipes', 'id')->where('status', 'published')],
            'meal_type_id' => ['sometimes', 'nullable', 'integer', 'exists:meal_types,id'],
            'timezone' => ['sometimes', 'required', 'timezone'],
            'consumed_at' => [$required, 'required', 'date'], 'servings' => [$required, 'numeric', 'min:0.25', 'max:100'],
            'calories' => ['sometimes', 'numeric', 'min:0', 'max:100000'], 'protein' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:10000'],
            'carbohydrates' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:10000'], 'fat' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:10000'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            ...WeighedFoodLog::rules(),
        ]);
        if (isset($data['consumed_at'])) {
            $zone = $data['timezone'] ?? 'Asia/Amman';
            $wallTime = CarbonImmutable::parse($data['consumed_at'], $zone)->setTimezone($zone);
            if (isset($data['timezone']) && $wallTime->toDateString() > CarbonImmutable::now($zone)->toDateString()) {
                throw ValidationException::withMessages(['consumed_at' => 'Choose today or an earlier date.']);
            }
            $data['consumed_at'] = $wallTime->toDateTimeString();
        }
        unset($data['timezone']);

        return $data;
    }

    private function rejectItemsWithRecipe(?array $items): void
    {
        if ($items !== null) {
            throw ValidationException::withMessages(['items' => 'Use either a recipe or weighed ingredients for one entry.']);
        }
    }

    private function logRelations(bool $hasItems, string $locale): array
    {
        $relations = ['mealType', 'recipe.category', 'recipe.ingredients.ingredient',
            'recipe.tags', 'recipe.mealTypes', 'recipe.dietaryPreferences',
            'recipe.translations' => fn ($query) => $query->where('locale', $locale)
                ->where('status', 'approved')->with('ingredientUnits')];
        if ($hasItems) $relations[] = 'items';

        return $relations;
    }

    private function recipeTotals(int $recipeId, float $servings, string $locale, RecipeNutrition $nutrition): array
    {
        $recipe = Recipe::query()->whereKey($recipeId)->where('status', 'published')
            ->whereHas('translations', fn ($translations) => $translations->where('locale', $locale)->where('status', 'approved'))
            ->with('ingredients.ingredient')->first();
        if (! $recipe || $recipe->servings < 1) {
            throw ValidationException::withMessages(['recipe_id' => 'The selected recipe is not available in the chosen language.']);
        }
        $values = $nutrition->portionForLogging($recipe, $servings);
        if ($values === null) {
            throw ValidationException::withMessages(['recipe_id' => $locale === 'ar'
                ? 'لا تتوفر قيم غذائية كاملة لهذه الوصفة.'
                : 'Complete nutrition values are unavailable for this recipe.']);
        }
        return ['calories' => $values['calories'], 'protein' => $values['protein'], 'carbohydrates' => $values['carbs'], 'fat' => $values['fat']];
    }

    private function localizedLog(DailyFoodLog $log, string $locale, RecipeTranslationService $presenter): array
    {
        $row = $log->toArray();
        $row['local_date'] = $log->consumed_at->toDateString();
        $row['local_time'] = $log->consumed_at->format('H:i');
        $recipe = $log->recipe;
        $translation = $recipe?->translations->first();
        if ($recipe && $translation && $recipe->status === 'published') {
            $row['recipe'] = $presenter->publicPayload($recipe, $translation);
        } else {
            $row['recipe'] = null;
        }
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $row['meal_type'] = $log->mealType ? ['id' => $log->mealType->id, 'name' => $log->mealType->{$nameField}, 'locale' => $locale] : null;

        return $row;
    }
}
