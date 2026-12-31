<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ingredient;
use App\Services\AiCompletionService;
use App\Services\AiGenerationQuotaService;
use App\Services\WeeklyPlannerAccess;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class FoodPhotoController extends Controller
{
    private const SCOPE = 'food-photo';

    public function status(Request $request, WeeklyPlannerAccess $access, AiGenerationQuotaService $quotas): JsonResponse
    {
        return response()->json($this->allowance($request, $access, $quotas))->header('Cache-Control', 'private, no-store');
    }

    public function scan(Request $request, WeeklyPlannerAccess $access, AiGenerationQuotaService $quotas, AiCompletionService $ai): JsonResponse
    {
        $allowance = $this->allowance($request, $access, $quotas);
        abort_unless($allowance['tier'] === 'plus', 403, 'Photo scanning requires Plus.');
        abort_unless($allowance['configured'], 503, 'Photo scanning is unavailable.');
        $data = $request->validate(['image' => ['required', 'string', 'max:2200000'], 'consent' => ['required', 'accepted']]);
        $photo = $this->cleanImage($data['image']);
        $locale = RecipeLocale::fromRequest($request);

        // Only catalog ingredients with nutrition data and supported names may be suggested.
        $catalog = Ingredient::query()->select(['id', 'name', 'name_ar'])->whereNotNull('calories_per_100g')
            ->whereNotNull('protein_per_100g')->whereNotNull('carbohydrates_per_100g')->whereNotNull('fat_per_100g')
            ->orderBy('id')->limit(500)->get()->keyBy('id');
        abort_if($catalog->isEmpty(), 503, 'Nutrition catalog unavailable.');
        abort_unless($quotas->reserve($request, self::SCOPE, $allowance['limit']) === 'reserved', 429, 'Daily photo allowance used.');
        $completion = [];
        $successful = false;
        try {
            $completion = $ai->jsonWithUsage('food_photo', [
                'language' => $locale,
                'catalog' => $catalog->values()->toArray(),
                'format' => ['items' => [['name' => 'string', 'ingredient_id' => 'integer or null', 'grams' => 'number or null']]],
            ], $locale, null, $photo);
            $proposals = $completion['data']['items'] ?? null;
            abort_if(($completion['failure_code'] ?? null) !== null || ! is_array($proposals) || ! array_is_list($proposals) || count($proposals) > 12, 502, 'The photo could not be analyzed.');

            $items = [];
            foreach ($proposals as $proposal) {
                abort_unless(is_array($proposal) && is_string($proposal['name'] ?? null)
                    && trim($proposal['name']) !== '' && mb_strlen($proposal['name']) <= 100, 502, 'The photo result was incomplete.');
                $id = $proposal['ingredient_id'] ?? null;
                $ingredient = is_int($id) ? $catalog->get($id) : null;
                $grams = $proposal['grams'] ?? null;
                $grams = (is_int($grams) || is_float($grams)) && is_finite($grams) && $grams >= 0.01 && $grams <= 10000 ? round($grams, 2) : null;
                $items[] = ['name' => $ingredient ? ($locale === 'ar' ? $ingredient->name_ar : $ingredient->name) : trim($proposal['name']),
                    'detected_name' => trim($proposal['name']), 'ingredient_id' => $ingredient?->id, 'grams' => $grams];
            }
            $successful = true;
            return response()->json(['items' => $items, 'remaining' => $quotas->usage($request, self::SCOPE, $allowance['limit'])['remaining'], 'approximate' => true])
                ->header('Cache-Control', 'private, no-store');
        } finally {
            if (! $successful) $quotas->releaseGenerationAllowance($request, self::SCOPE);
            $quotas->record($request, 'food_photo', $successful ? 'success' : 'failure', $completion);
        }
    }

    private function allowance(Request $request, WeeklyPlannerAccess $access, AiGenerationQuotaService $quotas): array
    {
        $tier = $access->status($request->user())['tier'];
        $limit = (int) config('ai.photo_daily_limit', 10);
        $quota = $quotas->usage($request, self::SCOPE, $limit);
        return ['tier' => $tier, 'limit' => $limit, 'remaining' => $tier === 'plus' ? $quota['remaining'] : 0,
            'configured' => config('ai.provider') === 'groq' && filled(config('services.groq.api_key'))
                && filled(config('services.groq.vision_model')) && function_exists('imagecreatefromstring')];
    }

    private function cleanImage(string $encoded): string
    {
        // Browser resizes and strips metadata. Re-decode server-side: never trust file names or data URLs.
        $bytes = str_starts_with($encoded, 'data:image/jpeg;base64,') ? base64_decode(substr($encoded, 23), true) : false;
        $size = $bytes !== false ? @getimagesizefromstring($bytes) : false;
        if (! $size || $size[2] !== IMAGETYPE_JPEG || $size[0] > 1600 || $size[1] > 1600 || $size[0] < 1 || $size[1] < 1) {
            throw ValidationException::withMessages(['image' => 'Choose a valid food photo (JPEG, up to 1600 pixels).']);
        }
        $image = @imagecreatefromstring($bytes);
        if (! $image) throw ValidationException::withMessages(['image' => 'Choose a valid food photo.']);
        ob_start();
        imagejpeg($image, null, 82);
        $clean = ob_get_clean();
        return 'data:image/jpeg;base64,'.base64_encode($clean);
    }
}
