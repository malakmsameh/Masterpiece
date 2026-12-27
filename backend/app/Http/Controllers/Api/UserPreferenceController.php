<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Support\RecipeLocale;

class UserPreferenceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $field = $locale === 'ar' ? 'name_ar' : 'name';
        $user = $request->user()->load(['allergies:id,name,name_ar', 'dietaryPreferences:id,name,name_ar']);
        $present = fn ($rows) => $rows->map(fn ($row) => ['id' => $row->id, 'name' => $row->{$field}, 'locale' => $locale]);
        return response()->json(['locale' => $locale, 'allergies' => $present($user->allergies), 'dietary_preferences' => $present($user->dietaryPreferences)]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'allergies' => ['sometimes', 'array', 'max:100'],
            'allergies.*.id' => ['required', 'integer', 'distinct', 'exists:allergies,id'],
            'allergies.*.severity' => ['sometimes', 'in:mild,moderate,severe'],
            'allergies.*.notes' => ['nullable', 'string', 'max:1000'],
            'dietary_preference_ids' => ['sometimes', 'array', 'max:100'],
            'dietary_preference_ids.*' => ['integer', 'distinct', 'exists:dietary_preferences,id'],
        ]);
        if (array_key_exists('allergies', $data)) {
            $sync = [];
            foreach ($data['allergies'] as $allergy) $sync[$allergy['id']] = ['severity' => $allergy['severity'] ?? 'moderate', 'notes' => $allergy['notes'] ?? null];
            $request->user()->allergies()->sync($sync);
        }
        if (array_key_exists('dietary_preference_ids', $data)) $request->user()->dietaryPreferences()->sync($data['dietary_preference_ids']);
        return $this->index($request);
    }
}
