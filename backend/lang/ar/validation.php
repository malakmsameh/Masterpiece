<?php

return [
    'accepted' => 'يجب الموافقة على :attribute.',
    'array' => 'يجب أن يكون :attribute قائمة.',
    'in' => 'قيمة :attribute المحددة غير صالحة.',
    'integer' => 'يجب أن يكون :attribute عدداً صحيحاً.',
    'max' => ['array' => 'يجب ألا يزيد عدد عناصر :attribute عن :max.', 'numeric' => 'يجب ألا تزيد قيمة :attribute عن :max.', 'string' => 'يجب ألا يتجاوز :attribute :max حرفاً.'],
    'min' => ['array' => 'يجب أن يحتوي :attribute على :min عناصر على الأقل.', 'numeric' => 'يجب ألا تقل قيمة :attribute عن :min.', 'string' => 'يجب ألا يقل طول :attribute عن :min أحرف.'],
    'required' => 'حقل :attribute مطلوب.',
    'required_if' => 'حقل :attribute مطلوب عندما تكون قيمة :other هي :value.',
    'required_with' => 'حقل :attribute مطلوب عند إدخال :values.',
    'string' => 'يجب أن يكون :attribute نصاً.',
    'attributes' => [
        'mode' => 'طريقة الإنشاء', 'description' => 'وصف الوصفة المطلوبة', 'guidance' => 'التوجيهات الإضافية',
        'ingredients' => 'المكونات', 'ingredients.*.name' => 'اسم المكون', 'ingredients.*.qty' => 'الكمية المتوفرة',
        'ingredients.*.unit' => 'وحدة القياس', 'servings' => 'عدد الحصص', 'avoid' => 'المكونات المطلوب تجنبها',
        'dietary_preferences' => 'التفضيلات الغذائية', 'max_time' => 'الحد الأقصى للوقت', 'ingredient_policy' => 'خيار المكونات',
    ],
];
