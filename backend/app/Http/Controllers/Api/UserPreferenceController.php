<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserPreferenceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user()->load(['allergies:id,name,name_ar', 'dietaryPreferences:id,name,name_ar']);
        return response()->json(['allergies' => $user->allergies, 'dietary_preferences' => $user->dietaryPreferences]);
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
