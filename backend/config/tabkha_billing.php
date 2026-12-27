<?php

return [
    // Sandbox-only by design. These are demo prices, not a launch pricing decision.
    'key' => env('STRIPE_TEST_SECRET'),
    'webhook' => env('STRIPE_TEST_WEBHOOK_SECRET'),
    'origin' => env('TABKHA_TEST_CHECKOUT_ORIGIN', 'http://127.0.0.1:8096'),
    'plans' => [
        'monthly' => ['amount' => 299, 'interval' => 'month', 'name' => 'Tabkha Plus (Stripe Test Monthly)'],
        'yearly' => ['amount' => 2499, 'interval' => 'year', 'name' => 'Tabkha Plus (Stripe Test Yearly)'],
    ],
];
