<?php

return [
    'accepted' => 'The :attribute field must be accepted.',
    'array' => 'The :attribute field must be an array.',
    'in' => 'The selected :attribute is invalid.',
    'integer' => 'The :attribute field must be an integer.',
    'max' => ['array' => 'The :attribute may not have more than :max items.', 'numeric' => 'The :attribute may not be greater than :max.', 'string' => 'The :attribute may not be greater than :max characters.'],
    'min' => ['array' => 'The :attribute must have at least :min items.', 'numeric' => 'The :attribute must be at least :min.', 'string' => 'The :attribute must be at least :min characters.'],
    'required' => 'The :attribute field is required.',
    'required_if' => 'The :attribute field is required when :other is :value.',
    'required_with' => 'The :attribute field is required when :values is present.',
    'string' => 'The :attribute field must be a string.',
    'attributes' => [
        'mode' => 'generation mode', 'description' => 'recipe request', 'guidance' => 'additional guidance',
        'ingredients' => 'ingredients', 'ingredients.*.name' => 'ingredient name', 'ingredients.*.qty' => 'available amount',
        'ingredients.*.unit' => 'measurement unit', 'servings' => 'servings', 'avoid' => 'ingredients to avoid',
        'dietary_preferences' => 'dietary preferences', 'max_time' => 'maximum time', 'ingredient_policy' => 'ingredient option',
    ],
];
