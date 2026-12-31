<?php

namespace App\Services;

final class AdultEnergyEstimate
{
    public const ACTIVITY = ['light' => 1.375, 'moderate' => 1.55, 'active' => 1.725];
    public const GOALS = ['lose', 'maintain', 'gain', 'bulk', 'balanced'];

    public function bmi(float $height, float $weight): array
    {
        $bmi = $weight / (($height / 100) ** 2);
        return ['bmi' => round($bmi, 1), 'bmi_category' => match (true) {
            $bmi < 18.5 => 'underweight',
            $bmi < 25 => 'healthy_weight',
            $bmi < 30 => 'overweight',
            default => 'obesity',
        }];
    }

    public function calculate(int $age, float $height, float $weight, string $sex, string $activity): array
    {
        $resting = 10 * $weight + 6.25 * $height - 5 * $age + ($sex === 'male' ? 5 : -161);

        return [
            ...$this->bmi($height, $weight),
            'bmr' => (int) round($resting),
            'tdee' => (int) round($resting * self::ACTIVITY[$activity]),
        ];
    }
}
