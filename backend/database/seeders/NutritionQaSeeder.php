<?php

namespace Database\Seeders;

use App\Models\Allergy;
use App\Models\DietaryPreference;
use App\Models\Ingredient;
use App\Models\MealType;
use App\Models\Recipe;
use App\Models\User;
use App\Services\RecipeNutrition;
use App\Services\WeeklyPlannerAccess;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

final class NutritionQaSeeder extends Seeder
{
    public function run(RecipeNutrition $nutrition): void
    {
        $connection = DB::connection();
        if (! app()->environment('local') || $connection->getDriverName() !== 'mysql'
            || $connection->getConfig('host') !== '127.0.0.1'
            || $connection->getDatabaseName() !== 'tabkha_demo_2'
            || $connection->selectOne('SELECT DATABASE() AS name')->name !== 'tabkha_demo_2') {
            throw new RuntimeException('Nutrition QA fixtures require the isolated local tabkha_demo_2 database.');
        }

        DB::transaction(function () use ($nutrition) {
            $recipes = Recipe::query()->where('status', 'published')->orderBy('id')->take(12)
                ->with('ingredients.ingredient')->get();
            if ($recipes->count() !== 12) throw new RuntimeException('Expected at least 12 published demo recipes.');
            $lunchId = MealType::where('slug', 'lunch')->firstOrFail()->id;
            $diet = DietaryPreference::where('slug', 'vegetarian')->firstOrFail();
            $allergies = Allergy::where('is_active', true)->orderBy('id')->get();
            $trial = DB::table('subscription_plans')->where('name', WeeklyPlannerAccess::TRIAL)->first();
            $day = today()->startOfWeek();
            $configuredPassword = getenv('TABKHA_QA_PASSWORD');
            if ($configuredPassword && strlen($configuredPassword) < 12) {
                throw new RuntimeException('Use a QA password of at least 12 characters.');
            }

            foreach ($recipes as $index => $recipe) {
                $number = $index + 1;
                $email = sprintf('nutrition-qa-%02d@tabkha.test', $number);
                $user = User::firstOrNew(['email' => $email]);
                if (! $user->exists) {
                    $user->fill([
                        'name' => "Nutrition QA $number", 'password' => $configuredPassword ?: Str::random(32),
                        'status' => $number === 12 ? 'inactive' : 'active',
                        'date_of_birth' => '1995-06-15', 'gender' => $number % 2 ? 'female' : 'male',
                        'email_verified_at' => now(),
                    ])->save();
                }
                $goal = ['lose', 'maintain', 'gain', 'bulk'][$index % 4];
                $user->profile()->firstOrCreate([], [
                    'height_cm' => 160 + $number, 'current_weight' => 65 + $number, 'target_weight' => 65 + $number,
                    'activity_level' => ['light', 'moderate', 'active'][$index % 3],
                    'fitness_goal' => $goal, 'daily_calorie_target' => 2000, 'daily_water_target' => 2000,
                ]);
                $user->dietaryPreferences()->syncWithoutDetaching([$diet->id]);
                if ($index < 6 && $allergies->isNotEmpty()) {
                    $user->allergies()->syncWithoutDetaching([
                        $allergies[$index % $allergies->count()]->id => ['severity' => 'moderate'],
                    ]);
                }
                $user->savedRecipes()->firstOrCreate(['recipe_id' => $recipe->id]);
                $user->ratings()->firstOrCreate(['recipe_id' => $recipe->id], [
                    'rating' => 3 + $index % 3, 'review' => 'QA fixture', 'review_ar' => 'بيانات اختبار',
                ]);
                $plan = $user->mealPlans()->firstOrCreate(['title' => 'Nutrition QA week'], [
                    'plan_type' => 'weekly', 'start_date' => $day, 'end_date' => $day->copy()->addDays(6),
                    'daily_calorie_target' => 2000, 'status' => 'active',
                ]);
                $portions = [0.5, 1, 1.5][$index % 3];
                $plan->meals()->firstOrCreate(['notes' => 'Nutrition QA sample'], [
                    'recipe_id' => $recipe->id, 'meal_type_id' => $lunchId,
                    'scheduled_date' => $plan->start_date->copy()->addDays($index % 7), 'servings' => $portions,
                ]);
                $values = $nutrition->portionForLogging($recipe, $portions);
                if ($values === null) throw new RuntimeException('Expected complete nutrition for a QA recipe.');
                $user->foodLogs()->firstOrCreate(['notes' => 'Nutrition QA sample'], [
                    'recipe_id' => $recipe->id, 'meal_type_id' => $lunchId,
                    'consumed_at' => $day->copy()->setHour(13), 'servings' => $portions,
                    'calories' => $values['calories'], 'protein' => $values['protein'],
                    'carbohydrates' => $values['carbs'], 'fat' => $values['fat'],
                ]);
                $user->waterLogs()->firstOrCreate(['logged_at' => $day->copy()->setHour(9)], ['amount_ml' => 250 + $index * 25]);
                $schedule = $user->fastingSchedules()->firstOrCreate(['name' => 'Nutrition QA schedule'], [
                    'fasting_hours' => 12, 'eating_hours' => 12,
                    'is_active' => ! $user->fastingSchedules()->where('is_active', true)->exists(),
                ]);
                $start = $day->copy()->subDay()->setHour(19);
                $user->fastingSessions()->firstOrCreate(['fasting_schedule_id' => $schedule->id, 'started_at' => $start], [
                    'status' => 'completed', 'ended_at' => $start->copy()->addHours(12),
                ]);
                if ($trial && $index < 4) {
                    $user->subscriptions()->firstOrCreate(['subscription_plan_id' => $trial->id], [
                        'start_date' => now()->subDays($index < 2 ? 1 : 9),
                        'end_date' => now()->addDays($index < 2 ? 6 : -2), 'status' => $index < 2 ? 'active' : 'expired',
                    ]);
                }
            }

            foreach ([
                ['red onion', 'onion', 'Use in cooked dishes; the flavor and color may change.', 'يُستخدم في الأطباق المطبوخة وقد يختلف اللون والطعم.'],
                ['fresh parsley', 'parsley', 'Use the same weight if both are fresh.', 'استخدم الوزن نفسه إذا كان كلاهما طازجًا.'],
                ['olive oil', 'corn oil', 'Use the same weight for sautéing; the flavor changes.', 'استخدم الوزن نفسه للتشويح، مع اختلاف النكهة.'],
            ] as [$from, $to, $notes, $notesAr]) {
                $pair = Ingredient::whereIn('name', [$from, $to])->pluck('id', 'name');
                if (! isset($pair[$from], $pair[$to])) continue;
                DB::table('ingredient_substitutions')->insertOrIgnore([
                    'ingredient_id' => $pair[$from], 'substitute_ingredient_id' => $pair[$to],
                    'ratio' => 1, 'notes' => $notes, 'notes_ar' => $notesAr, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        });
    }
}
