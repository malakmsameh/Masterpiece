<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Services\AiCompletionService;
use App\Services\AiGenerationQuotaService;
use App\Services\GeneratedRecipeNutrition;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Lang;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AiRecipeGeneratorController extends Controller
{
    private const PLATING_STYLES = ['tossed', 'layered', 'bowl'];
    private const PLATING_ELEMENTS = ['greens', 'legumes', 'red_vegetables', 'grains', 'golden_pieces', 'pale_pieces'];

    public function quota(Request $request, AiGenerationQuotaService $quotas): JsonResponse
    {
        $usage = $quotas->usage($request);
        $locale = in_array($request->query('locale'), ['ar', 'en'], true) ? $request->query('locale') : 'ar';
        return response()->json(['quota' => $this->publicQuota($usage, $locale)]);
    }

    public function generate(Request $request, AiCompletionService $ai, AiGenerationQuotaService $quotas, GeneratedRecipeNutrition $nutrition): JsonResponse
    {
        if (in_array($request->input('locale'), ['ar', 'en'], true)) app()->setLocale($request->input('locale'));
        $data = $request->validate([
            'locale' => ['sometimes', 'string', 'in:ar,en'],
            'mode' => ['required', 'in:describe,ingredients'],
            'description' => ['required_if:mode,describe', 'nullable', 'string', 'min:3', 'max:1000'],
            'guidance' => ['nullable', 'string', 'max:1000'],
            'ingredients' => ['required_if:mode,ingredients', 'nullable', 'array', 'min:1', 'max:30'],
            'ingredients.*.name' => ['required_with:ingredients', 'string', 'max:100'],
            'ingredients.*.qty' => ['nullable', 'string', 'max:40'],
            'ingredients.*.unit' => ['nullable', 'string', 'max:30'],
            'servings' => ['nullable', 'integer', 'min:1', 'max:30'],
            'avoid' => ['nullable', 'array', 'max:20'],
            'avoid.*' => ['required', 'string', 'max:100'],
            'dietary_preferences' => ['nullable', 'array', 'max:20'],
            'dietary_preferences.*' => ['required', 'string', 'max:100'],
            'max_time' => ['nullable', 'integer', 'min:1', 'max:1440'],
            'ingredient_policy' => ['nullable', 'in:only_available,allow_additional'],
        ]);
        $locale = $data['locale'] ?? (in_array(config('app.locale'), ['ar', 'en'], true) ? config('app.locale') : 'ar');
        $mode = $data['mode'];
        $user = Auth::guard('sanctum')->user();
        if ($user && $user->status === 'inactive') return response()->json(['message' => $this->t($locale, 'Your account cannot use the recipe generator.')], 403);

        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $categories = Category::query()->whereNotNull($nameField)->where($nameField, '<>', '')->orderBy($nameField)->get(['id', $nameField]);
        if ($categories->isEmpty()) return response()->json(['message' => $this->t($locale, 'There are no recipe categories available right now.')], 422);

        $reservation = $quotas->reserve($request);
        $usage = $quotas->usage($request);
        if ($reservation === 'guest_ip') {
            return response()->json(['message' => $this->t($locale, 'Guest generation is temporarily limited from this network. Please sign in or try again tomorrow.'), 'quota' => $this->publicQuota($usage, $locale)], 429);
        }
        if ($reservation === 'quota') {
            $message = $usage['tier'] === 'guest'
                ? $this->t($locale, 'You have used today’s guest recipe generations. Create a free account for a larger daily allowance.')
                : $this->t($locale, 'You have used today’s recipe generations. Your allowance resets tomorrow.');
            return response()->json(['message' => $message, 'quota' => $this->publicQuota($usage, $locale), 'register_url' => $usage['tier'] === 'guest' ? 'login.html?mode=register' : null], 429);
        }

        $ingredientPolicy = $data['ingredient_policy'] ?? 'allow_additional';
        $pantryStaples = collect(explode(',', (string) config('ai.generator.pantry_staples', '')))->map(fn ($item) => trim($item))->filter()->unique()->take(20)->values()->all();
        $providedIngredients = $mode === 'ingredients' ? array_values($data['ingredients'] ?? []) : [];
        $availableIngredients = $providedIngredients;
        foreach ($pantryStaples as $staple) $availableIngredients[] = ['name' => $staple, 'qty' => '', 'unit' => '', 'configured_pantry_staple' => true];
        $requestContext = [
            'mode' => $mode,
            'natural_language_request' => $data['description'] ?? '',
            'additional_guidance' => $data['guidance'] ?? '',
            'available_ingredients' => $availableIngredients,
            'configured_pantry_staples' => $pantryStaples,
            'ingredient_policy' => $ingredientPolicy,
            'requested_servings' => $data['servings'] ?? 2,
            'ingredients_to_avoid' => array_values($data['avoid'] ?? []),
            'dietary_preferences' => array_values($data['dietary_preferences'] ?? []),
            'maximum_total_time_minutes' => $data['max_time'] ?? null,
            'locale' => $locale,
            'measurement_guidance' => 'If available amounts are blank, suggest practical positive numeric ingredient amounts for the requested servings (two by default). Supply a unit, preferably g, or ml for liquids. Use decimal digits without units in the quantity field. Specify food state, such as cooked chickpeas or raw cucumber. Mark suggested amounts approximate. Do not estimate nutrition.',
            'existing_categories' => $categories->map(fn ($category) => ['id' => (int) $category->id, 'name' => $category->{$nameField}])->values()->all(),
            'required_json_schema' => [
                'title' => 'string', 'description' => 'string', 'category_id' => 'integer from existing_categories',
                'preparation_time' => 'integer minutes', 'cooking_time' => 'integer minutes', 'servings' => 'integer', 'difficulty' => 'easy|medium|hard',
                'dietary_information' => ['string'],
                'ingredients' => [['name' => 'string', 'quantity' => 'string; empty if not reliably estimable', 'unit' => 'string', 'notes' => 'string', 'source_index' => 'integer into available_ingredients or null', 'approximate' => 'boolean']],
                'instructions' => ['ordered string steps'],
                'plating' => [
                    'style' => implode('|', self::PLATING_STYLES),
                    'elements' => ['Choose 1 to 4 visible components actually present in the finished dish: '.implode('|', self::PLATING_ELEMENTS)],
                ],
                'nutrition_highlights' => ['Up to two factual observations about ingredients and the nutrients they contribute. No nutrient amounts, health claims, or allergy assurances.'],
            ],
        ];

        try {
            $completion = $ai->jsonWithUsage('public_recipe_generator', $requestContext, $locale);
            if (($completion['failure_code'] ?? null) !== null) {
                $quotas->record($request, $mode, 'failure', $completion);
                $quotas->releaseGenerationAllowance($request);

                return response()->json(['message' => $this->t($locale, 'The recipe service is temporarily unavailable. Please try again shortly.')], 502);
            }
            $proposal = $completion['data'];
            if (! is_array($proposal) || ! $this->validProposal(
                $proposal,
                $categories->pluck('id')->map(fn ($id) => (int) $id)->all(),
                $mode,
                count($availableIngredients),
                $ingredientPolicy,
                (int) ($data['servings'] ?? 2),
                (int) ($data['max_time'] ?? 0),
                array_values($data['avoid'] ?? []),
                $availableIngredients
            )) {
                $quotas->record($request, $mode, 'failure', $completion);
                $quotas->releaseGenerationAllowance($request);
                return response()->json(['message' => $this->t($locale, 'The recipe generator returned an incomplete or inconsistent result. Nothing was saved; please try again.')], 502);
            }

            $normalizedIngredients = collect($proposal['ingredients'])->map(function (array $item) use ($availableIngredients, $mode): array {
                $source = $item['source_index'] === null ? null : ($availableIngredients[$item['source_index']] ?? null);
                return [
                    'name' => trim($item['name']), 'quantity' => trim($item['quantity']), 'unit' => trim($item['unit']),
                    'notes' => trim($item['notes']), 'approximate' => true,
                    'availability' => $mode === 'describe' ? 'unspecified' : ($source ? 'available' : 'additional'),
                    'availability_source' => ! $source ? null : (! empty($source['configured_pantry_staple']) ? 'configured_pantry_staple' : 'user_supplied'),
                    'available_quantity' => $source ? trim((string) ($source['qty'] ?? '').' '.($source['unit'] ?? '')) : null,
                ];
            })->values();
            $recipe = [
                'title' => trim($proposal['title']), 'description' => trim($proposal['description']),
                'category' => ['id' => (int) $proposal['category_id'], 'name' => $categories->firstWhere('id', (int) $proposal['category_id'])?->{$nameField}],
                'preparation_time' => (int) $proposal['preparation_time'], 'cooking_time' => (int) $proposal['cooking_time'],
                'servings' => (int) $proposal['servings'], 'difficulty' => $proposal['difficulty'],
                'dietary_information' => array_values($proposal['dietary_information']),
                'ingredients' => $normalizedIngredients->all(),
                'available_ingredients' => $normalizedIngredients->where('availability', 'available')->values()->all(),
                'additional_ingredients' => $normalizedIngredients->where('availability', 'additional')->values()->all(),
                'instructions' => array_values($proposal['instructions']),
                'nutrition' => $nutrition->estimate($normalizedIngredients->all(), (int) $proposal['servings']),
                'plating' => $this->plating($proposal['plating'] ?? null),
                'nutrition_highlights' => $this->stringList($proposal['nutrition_highlights'] ?? null, 2, 180)
                    ? array_values($proposal['nutrition_highlights']) : [],
                'publication_status' => 'generated_preview', 'is_ai_generated' => true,
            ];
            $quotas->record($request, $mode, 'success', $completion);
            $quota = $quotas->usage($request);

            return response()->json([
                'locale' => $locale, 'mode' => $mode, 'recipe' => $recipe, 'quota' => $this->publicQuota($quota, $locale),
                'message' => $recipe['nutrition'] === null
                    ? $this->t($locale, 'AI-generated suggestion. Nutrition is not available; this preview is not saved or published.')
                    : ($locale === 'ar' ? 'معاينة مقترحة غير منشورة. القيم الغذائية تقديرية.' : 'Unpublished AI preview with estimated nutrition.'),
            ]);
        } catch (\Throwable $exception) {
            $quotas->record($request, $mode, 'failure', ['provider' => config('ai.provider'), 'model' => config('services.groq.model'), 'failure_code' => 'generation_error']);
            $quotas->releaseGenerationAllowance($request);
            Log::warning('Public AI recipe generation failed.', ['exception' => $exception::class]);
            return response()->json(['message' => $this->t($locale, 'The recipe service is temporarily unavailable. Please try again shortly.')], 502);
        }
    }

    private function plating(mixed $plating): ?array
    {
        if (! is_array($plating) || ! in_array($plating['style'] ?? null, self::PLATING_STYLES, true)
            || ! $this->stringList($plating['elements'] ?? null, 4, 30)) return null;
        $elements = array_values(array_unique(array_intersect($plating['elements'], self::PLATING_ELEMENTS)));
        return $elements ? ['style' => $plating['style'], 'elements' => $elements] : null;
    }

    private function validProposal(array $recipe, array $categoryIds, string $mode, int $providedCount, string $policy, int $requestedServings, int $maxTime, array $avoid, array $availableIngredients): bool
    {
        if (! is_string($recipe['title'] ?? null) || trim($recipe['title']) === '' || mb_strlen($recipe['title']) > 255) return false;
        if (! is_string($recipe['description'] ?? null) || mb_strlen($recipe['description']) > 5000) return false;
        if (! is_numeric($recipe['category_id'] ?? null) || ! in_array((int) $recipe['category_id'], $categoryIds, true)) return false;
        foreach (['preparation_time', 'cooking_time'] as $field) if (! is_numeric($recipe[$field] ?? null) || (int) $recipe[$field] < 0 || (int) $recipe[$field] > 1440) return false;
        if (! is_numeric($recipe['servings'] ?? null) || (int) $recipe['servings'] < 1 || (int) $recipe['servings'] > 30 || (int) $recipe['servings'] !== $requestedServings) return false;
        if ($maxTime > 0 && ((int) $recipe['preparation_time'] + (int) $recipe['cooking_time']) > $maxTime) return false;
        if (! in_array($recipe['difficulty'] ?? null, ['easy', 'medium', 'hard'], true)) return false;
        if (! $this->stringList($recipe['dietary_information'] ?? null, 12, 100)) return false;
        if (! is_array($recipe['instructions'] ?? null) || count($recipe['instructions']) < 2 || count($recipe['instructions']) > 30) return false;
        foreach ($recipe['instructions'] as $step) if (! is_string($step) || trim($step) === '' || mb_strlen($step) > 1500) return false;
        if (! is_array($recipe['ingredients'] ?? null) || count($recipe['ingredients']) < 1 || count($recipe['ingredients']) > 30) return false;
        foreach ($recipe['ingredients'] as $ingredient) {
            if (! is_array($ingredient) || ! is_string($ingredient['name'] ?? null) || trim($ingredient['name']) === '' || mb_strlen($ingredient['name']) > 100
                || ! is_string($ingredient['quantity'] ?? null) || mb_strlen($ingredient['quantity']) > 40
                || ! is_string($ingredient['unit'] ?? null) || mb_strlen($ingredient['unit']) > 30
                || ! is_string($ingredient['notes'] ?? null) || mb_strlen($ingredient['notes']) > 300
                || ! is_bool($ingredient['approximate'] ?? null)) return false;
            $sourceIndex = $ingredient['source_index'] ?? null;
            if ($mode === 'describe' && $sourceIndex !== null) return false;
            if ($mode === 'ingredients' && $sourceIndex !== null && (! is_int($sourceIndex) || $sourceIndex < 0 || $sourceIndex >= $providedCount)) return false;
            if ($mode === 'ingredients' && $policy === 'only_available' && $sourceIndex === null) return false;
            if ($sourceIndex !== null && isset($availableIngredients[$sourceIndex]) && empty($availableIngredients[$sourceIndex]['configured_pantry_staple'])) {
                $available = $availableIngredients[$sourceIndex];
                $enteredQuantity = $this->leadingNumber((string) ($available['qty'] ?? ''));
                $recipeQuantity = $this->leadingNumber((string) ($ingredient['quantity'] ?? ''));
                $sameUnit = mb_strtolower(trim((string) ($available['unit'] ?? ''))) === mb_strtolower(trim((string) ($ingredient['unit'] ?? '')));
                if ($enteredQuantity !== null && $recipeQuantity !== null && $sameUnit && $recipeQuantity > $enteredQuantity) return false;
            }
        }
        $allOutputText = json_encode($recipe, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '';
        $normalizedOutput = ' '.preg_replace('/[^\p{L}\p{N}]+/u', ' ', mb_strtolower($allOutputText)).' ';
        foreach ($avoid as $excluded) {
            $normalizedExcluded = trim(preg_replace('/[^\p{L}\p{N}]+/u', ' ', mb_strtolower($excluded)) ?? '');
            if ($normalizedExcluded === '') continue;
            $variants = [$normalizedExcluded, $normalizedExcluded.'s', $normalizedExcluded.'es'];
            if (str_ends_with($normalizedExcluded, 'y')) $variants[] = mb_substr($normalizedExcluded, 0, -1).'ies';
            foreach (array_unique($variants) as $variant) if (str_contains($normalizedOutput, ' '.$variant.' ')) return false;
        }
        return true;
    }

    private function leadingNumber(string $value): ?float
    {
        return preg_match('/^\s*(\d+(?:\.\d+)?)/u', $value, $match) ? (float) $match[1] : null;
    }

    private function stringList(mixed $value, int $maxItems, int $maxLength): bool
    {
        if (! is_array($value) || count($value) > $maxItems) return false;
        foreach ($value as $item) if (! is_string($item) || mb_strlen($item) > $maxLength) return false;
        return true;
    }

    private function publicQuota(array $usage, string $locale): array
    {
        return ['tier' => $usage['tier'], 'limit' => $usage['limit'], 'used' => $usage['used'], 'remaining' => $usage['remaining'],
            'resets_at' => $usage['resets_at'], 'registration_prompt' => $usage['tier'] === 'guest' && $usage['remaining'] <= 1
                ? $this->t($locale, 'Create a free account for a larger daily allowance.') : null];
    }

    private function t(string $locale, string $message): string
    {
        $dictionary = Lang::get('ui', [], $locale);
        return is_array($dictionary) ? ($dictionary[$message] ?? $message) : $message;
    }
}
