<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Category;
use App\Models\DietaryPreference;
use App\Models\Ingredient;
use App\Models\MealType;
use App\Models\Recipe;
use App\Models\RecipeTranslation;
use App\Models\User;
use App\Models\UserSavedRecipe;
use App\Services\RecipeNutrition;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PresentationSeeder extends Seeder
{
    public static function refreshMedia(): void
    {
        if (! app()->environment('local') || DB::connection()->getDriverName() !== 'mysql' ||
            DB::connection()->getConfig('host') !== '127.0.0.1' ||
            ! preg_match('/\Atabkha_demo_[a-z0-9]{1,32}\z/', DB::connection()->getDatabaseName())) {
            throw new RuntimeException('Media updates require a local presentation database.');
        }

        $videos = require database_path('seeders/data/presentation-videos.php');
        $admin = Admin::where('email', 'admin@tabkha.test')->firstOrFail();
        DB::transaction(function () use ($videos, $admin) {
            foreach (require database_path('seeders/data/presentation-recipes.php') as $index => $record) {
                $title = $record[1];
                $photo = $record[8] ?? 'presentation-'.($index + 1).'.jpg';
                $media = [];
                if (isset($videos[$title])) {
                    $media['video_url'] = 'https://www.youtube.com/watch?v='.$videos[$title];
                }
                if (is_file(public_path('images/recipes/'.$photo))) {
                    $media['image'] = '/images/recipes/'.$photo;
                }
                if ($media) {
                    Recipe::where('admin_id', $admin->id)->where('title', $title)
                        ->where('status', 'published')->firstOrFail()->update($media);
                }
            }
        });
    }

    public function run(RecipeNutrition $nutrition): void
    {
        $password = getenv('TABKHA_DEMO_PASSWORD');
        if (! app()->environment('local') || DB::connection()->getDriverName() !== 'mysql' ||
            ! preg_match('/\Atabkha_demo_[a-z0-9]{1,32}\z/', DB::connection()->getDatabaseName()) ||
            DB::connection()->getConfig('host') !== '127.0.0.1' || ! $password || strlen($password) < 12) {
            throw new RuntimeException('Use the local presentation setup script with a demo password of at least 12 characters.');
        }

        DB::transaction(function () use ($password, $nutrition) {
            $this->call([MiddleEasternDatasetSeeder::class, SubscriptionPlanSeeder::class]);
            $user = User::create(['name' => 'Amina Demo', 'email' => 'cook@tabkha.test', 'password' => $password,
                'status' => 'active', 'gender' => 'female', 'email_verified_at' => now()]);
            $admin = Admin::create(['name' => 'Tabkha Demo Admin', 'email' => 'admin@tabkha.test',
                'password' => $password, 'is_active' => true]);
            $ingredients = Ingredient::all()->keyBy('name');
            $lunch = MealType::where('slug', 'lunch')->firstOrFail();
            $recipes = [];

            foreach (require database_path('seeders/data/presentation-recipes.php') as $record) {
                [$cuisine, $title, $arabic, $prep, $cook, $amounts, $method, $methodAr] = $record;
                $category = Category::firstOrCreate(['name' => $cuisine], [
                    'name_ar' => ['Mediterranean' => 'متوسطي', 'International' => 'عالمي'][$cuisine] ?? $cuisine,
                    'description' => "Recipes from the {$cuisine} collection.",
                    'description_ar' => 'وصفات من هذه المجموعة.',
                ]);
                $recipe = Recipe::create([
                    'title' => $title, 'title_ar' => $arabic, 'category_id' => $category->id,
                    'description' => 'A home-cooked recipe measured for four servings.',
                    'description_ar' => 'وصفة منزلية بأوزان محددة تكفي أربع حصص.',
                    'admin_id' => $admin->id, 'instructions' => $method, 'instructions_ar' => $methodAr,
                    'preparation_time' => $prep, 'cooking_time' => $cook, 'servings' => 4,
                    'difficulty' => 'easy', 'source_type' => 'admin', 'status' => 'draft',
                    'image' => isset($record[8]) ? '/images/recipes/'.$record[8] : null,
                    'nutrition_status' => 'estimated',
                ]);
                foreach ($amounts as $name => $grams) {
                    $ingredient = $ingredients->get($name) ?? throw new RuntimeException("Missing ingredient: {$name}");
                    $recipe->ingredients()->create(['ingredient_id' => $ingredient->id, 'quantity' => $grams, 'unit' => 'g']);
                }
                $values = $nutrition->calculate($recipe)['per_serving'];
                foreach (['calories', 'protein', 'carbs', 'fat'] as $key) {
                    if ($values[$key] === null) {
                        throw new RuntimeException("Missing {$key} source data for {$title}");
                    }
                }
                $recipe->update(collect($values)->mapWithKeys(fn ($value, $key) => [$key.'_per_serving' => $value])->all());
                $recipe->mealTypes()->attach($title === 'Lemon and Mint Sharbat'
                    ? MealType::where('slug', 'snack')->firstOrFail()->id : $lunch->id);
                foreach (['en' => $title, 'ar' => $arabic] as $locale => $localizedTitle) {
                    $ar = $locale === 'ar';
                    $content = [
                        'title' => $localizedTitle,
                        'description' => $ar ? 'وصفة منزلية بأوزان محددة تكفي أربع حصص.' : 'A home-cooked recipe measured for four servings.',
                        'instructions' => $ar ? $methodAr : $method,
                        'nutrition_note' => $ar
                            ? 'تقدير من أوزان المكونات وقيمها المرجعية لكل ١٠٠ غ. قد تختلف القيم حسب المنتج وطريقة الطهي.'
                            : 'Estimated from measured ingredient weights and reference values per 100 g. Brands and cooking yield can change the result.',
                    ];
                    $translation = $recipe->translations()->create([
                        ...$content, 'locale' => $locale, 'status' => 'approved', 'content_source' => 'manual',
                        'content_hash' => RecipeTranslation::hashContent($content),
                        'approved_at' => now(), 'reviewed_by_admin_id' => $admin->id,
                    ]);
                    foreach ($recipe->ingredients as $line) {
                        $translation->ingredientUnits()->create(['recipe_ingredient_id' => $line->id, 'unit_label' => $ar ? 'غ' : 'g']);
                    }
                }
                $recipe->update(['status' => 'published']);
                $recipes[] = $recipe;
            }

            $user->profile()->create(['height_cm' => 168, 'current_weight' => 66, 'target_weight' => 66,
                'activity_level' => 'moderate', 'fitness_goal' => 'maintain', 'daily_calorie_target' => 2000, 'daily_water_target' => 2000]);
            $vegetarian = DietaryPreference::where('slug', 'vegetarian')->firstOrFail();
            $user->dietaryPreferences()->attach($vegetarian->id);
            $user->fastingSchedules()->create(['name' => 'Demo overnight schedule', 'fasting_hours' => 12,
                'eating_hours' => 12, 'eating_start_time' => '08:00', 'is_active' => true]);
            $plan = $user->mealPlans()->create(['title' => 'Demo tasting week', 'start_date' => today(),
                'end_date' => today()->addDays(6), 'daily_calorie_target' => 2000]);
            foreach ([$recipes[4], $recipes[6], $recipes[12]] as $offset => $recipe) {
                $recipe->dietaryPreferences()->attach($vegetarian->id);
                UserSavedRecipe::create(['user_id' => $user->id, 'recipe_id' => $recipe->id]);
                $plan->meals()->create(['recipe_id' => $recipe->id, 'meal_type_id' => $lunch->id,
                    'scheduled_date' => today()->addDays($offset), 'servings' => 1.5]);
                $portion = $nutrition->calculate($recipe, 1.5)['portion'];
                $user->foodLogs()->create(['recipe_id' => $recipe->id, 'meal_type_id' => $lunch->id,
                    'consumed_at' => today()->subDays($offset)->setHour(12), 'servings' => 1.5,
                    'calories' => $portion['calories'], 'protein' => $portion['protein'],
                    'carbohydrates' => $portion['carbs'], 'fat' => $portion['fat']]);
            }
        });
        self::refreshMedia();
    }
}
