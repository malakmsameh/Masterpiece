<?php

namespace App\Services;

final class AdultEnergyEstimate
{
    public const ACTIVITY = ['light' => 1.375, 'moderate' => 1.55, 'active' => 1.725];

    public function calculate(int $age, float $height, float $weight, string $sex, string $activity): array
    {
        $resting = 10 * $weight + 6.25 * $height - 5 * $age + ($sex === 'male' ? 5 : -161);

        return [
            'bmi' => round($weight / (($height / 100) ** 2), 1),
            'bmr' => (int) round($resting),
            'tdee' => (int) round($resting * self::ACTIVITY[$activity]),
        ];
    }
}
