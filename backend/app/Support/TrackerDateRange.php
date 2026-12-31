<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class TrackerDateRange
{
    public static function zone(Request $request): string
    {
        return $request->validate(['timezone' => ['nullable', 'timezone']])['timezone'] ?? 'Asia/Amman';
    }

    public static function ensureLimit(CarbonImmutable $from, CarbonImmutable $to): void
    {
        if ($to->greaterThan($from->addDays(30))) {
            throw ValidationException::withMessages(['to' => 'Choose a range of at most 31 days.']);
        }
    }

    public static function apply($query, Request $request, string $column)
    {
        $zone = self::zone($request);
        $data = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);
        $from = isset($data['from']) ? CarbonImmutable::parse($data['from'], $zone)->startOfDay() : null;
        $to = isset($data['to']) ? CarbonImmutable::parse($data['to'], $zone)->startOfDay() : null;
        if ($from && $to) self::ensureLimit($from, $to);
        if ($from) $query->where($column, '>=', $from->utc()->toDateTimeString());
        if ($to) $query->where($column, '<', $to->addDay()->utc()->toDateTimeString());
        return $query;
    }
}
