<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class UserProfileSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {

		// These named accounts are development fixtures created by DemoUserSeeder.
		// Profiles are insert-only so any profile edited by a developer is preserved.
		$profiles = [
			'amina@gmail.com' => [165, 62, 60, 'light', 'maintain', 2000, 2000],
			'omar@gmail.com' => [178, 82, 78, 'moderate', 'lose', 2300, 2500],
			'lina@gmail.com' => [160, 58, 58, 'light', 'maintain', 1900, 2000],
			'yazan@gmail.com' => [181, 86, 82, 'active', 'lose', 2500, 2700],
			'noor@gmail.com' => [168, 68, 68, 'moderate', 'maintain', 2100, 2200],
		];

		foreach ($profiles as $email => [$height, $weight, $target, $activity, $goal, $calories, $water]) {
			$user = User::query()->where('email', $email)->first();
			if (! $user) continue;

			UserProfile::query()->firstOrCreate(
				['user_id' => $user->id],
				[
					'height_cm' => $height,
					'current_weight' => $weight,
					'target_weight' => $target,
					'activity_level' => $activity,
					'fitness_goal' => $goal,
					'daily_calorie_target' => $calories,
					'daily_water_target' => $water,
				],
			);
		}
    }
}
