<?php

return [
    'provider' => env('AI_PROVIDER', 'groq'),
    'timeout' => (int) env('AI_TIMEOUT', 24),
    'connect_timeout' => (int) env('AI_CONNECT_TIMEOUT', 5),
    'cost_per_million_input' => in_array(env('GROQ_INPUT_COST_PER_MILLION'), [null, ''], true) ? null : (float) env('GROQ_INPUT_COST_PER_MILLION'),
    'cost_per_million_output' => in_array(env('GROQ_OUTPUT_COST_PER_MILLION'), [null, ''], true) ? null : (float) env('GROQ_OUTPUT_COST_PER_MILLION'),
    'photo_daily_limit' => max(1, min(50, (int) env('AI_PHOTO_DAILY_LIMIT', 10))),
    'generator' => [
        // Provisional launch defaults; tune from recorded usage and verified provider pricing.
        'guest_daily_limit' => max(1, (int) env('AI_GENERATOR_GUEST_DAILY_LIMIT', 3)),
        'free_daily_limit' => max(1, (int) env('AI_GENERATOR_FREE_DAILY_LIMIT', 10)),
        'premium_daily_limit' => max(1, (int) env('AI_GENERATOR_PREMIUM_DAILY_LIMIT', 50)),
        // Deliberately generous so a shared public IP is not treated as one account.
        'guest_ip_daily_limit' => max(1, (int) env('AI_GENERATOR_GUEST_IP_DAILY_LIMIT', 300)),
        'pantry_staples' => env('AI_GENERATOR_PANTRY_STAPLES', ''),
    ],
];
