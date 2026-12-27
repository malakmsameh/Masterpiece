<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RecipeCookController extends Controller
{
    public function show(Request $request, Recipe $recipe): JsonResponse
    {
        abort_unless($recipe->status === 'published', 404);
        $locale = RecipeLocale::fromRequest($request);
        $translation = $recipe->translations()->where('locale', $locale)
            ->where('status', 'approved')->with('ingredientUnits')->firstOrFail();
        $options = $request->validate([
            'portions' => ['sometimes', 'required', 'numeric', 'between:0.25,100', 'multiple_of:0.25'],
        ]);
        $base = (float) $recipe->servings;
        $portions = isset($options['portions']) ? (float) $options['portions'] : ($base > 0 ? $base : null);
        abort_if(isset($options['portions']) && $base <= 0, 422, 'This recipe has no original serving count.');
        $factor = $base > 0 ? $portions / $base : 1.0;
        // The published instructions use one line per step. Do not rewrite times,
        // temperatures, ingredient mentions, or quantities embedded in the text.
        $steps = array_values(array_filter(
            array_map('trim', preg_split('/\R/u', (string) $translation->instructions) ?: []),
            static fn (string $step): bool => $step !== ''
        ));
        if (count($steps) === 1) {
            // Legacy recipes sometimes store several sentences on one line.
            $steps = preg_split('/(?<=[.!?؟])\s+(?=\p{L})/u', $steps[0], -1, PREG_SPLIT_NO_EMPTY) ?: $steps;
        }
        $units = $translation->ingredientUnits->keyBy('recipe_ingredient_id');
        $ingredients = $recipe->ingredients()->with('ingredient')->orderBy('id')->get()
            ->map(function (RecipeIngredient $line) use ($locale, $factor, $units): array {
                $label = trim((string) $units->get($line->id)?->unit_label);
                $quantity = $line->quantity;
                // Do not guess a localized unit. A stored gram value is a safe fallback.
                if (($label === '' || $quantity === null) && $line->quantity_grams > 0) {
                    $label = $locale === 'ar' ? 'غ' : 'g';
                    $quantity = $line->quantity_grams;
                }
                return [
                    'id' => $line->id,
                    'name' => $locale === 'ar' ? $line->ingredient?->name_ar : $line->ingredient?->name,
                    'quantity' => $quantity !== null && $label !== '' ? round($quantity * $factor, 4) : null,
                    'unit' => $label !== '' ? $label : null,
                    'notes' => $locale === 'ar' ? $line->notes_ar : $line->notes,
                ];
            })->all();
        return response()->json([
            'id' => $recipe->id,
            'title' => $translation->title,
            'locale' => $locale,
            'base_servings' => $base > 0 ? $base : null,
            'servings' => $portions,
            'steps' => $steps,
            'revision' => hash('sha256', implode("\n", $steps)),
            'ingredients' => $ingredients,
        ]);
    }
}
