<?php

namespace App\Support;

use Illuminate\Http\Request;

final class RecipeLocale
{
    public static function fromRequest(Request $request): string
    {
        $data = $request->validate([
            'locale' => ['sometimes', 'required', 'string', 'in:ar,en'],
        ]);

        $default = config('app.locale', 'ar');

        return $data['locale'] ?? (in_array($default, ['ar', 'en'], true) ? $default : 'ar');
    }
}
