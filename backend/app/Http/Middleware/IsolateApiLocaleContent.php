<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Keeps bilingual legacy model fields out of every API response unless they match the request locale. */
class IsolateApiLocaleContent
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        if (! $response instanceof JsonResponse) return $response;

        $locale = $request->query('locale', $request->input('locale', config('app.locale', 'ar')));
        $locale = in_array($locale, ['ar', 'en'], true) ? $locale : 'ar';
        $response->setData($this->isolate($response->getData(true), $locale));

        return $response;
    }

    private function isolate(mixed $value, string $locale, ?string $parentKey = null): mixed
    {
        if (! is_array($value)) return $value;

        if (array_is_list($value)) {
            if ($parentKey === 'translations' && collect($value)->contains(fn ($row) => is_array($row) && (array_key_exists('title', $row) || array_key_exists('description', $row) || array_key_exists('instructions', $row)))) {
                $value = array_values(array_filter($value, fn ($row) => ! is_array($row) || ($row['locale'] ?? null) === $locale));
            }
            return array_map(fn ($item) => $this->isolate($item, $locale, $parentKey), $value);
        }

        $localizedRow = false;
        foreach (['name', 'title', 'description', 'instructions', 'notes', 'nutrition_note'] as $field) {
            $arabicField = $field.'_ar';
            if (! array_key_exists($arabicField, $value)) continue;
            $localizedRow = true;
            $selected = $locale === 'ar' ? ($value[$arabicField] ?? null) : ($value[$field] ?? null);
            unset($value[$arabicField]);
            if (is_string($selected) && trim($selected) !== '') $value[$field] = $selected;
            else unset($value[$field]);
        }
        if ($localizedRow && ! array_key_exists('locale', $value)) $value['locale'] = $locale;

        if (isset($value['unit_labels']) && is_array($value['unit_labels'])) {
            $selectedUnit = $value['unit_labels'][$locale] ?? null;
            unset($value['unit_labels']);
            if ($selectedUnit !== null) $value['unit_label'] = $selectedUnit;
        }

        foreach ($value as $key => $child) $value[$key] = $this->isolate($child, $locale, (string) $key);
        return $value;
    }
}
