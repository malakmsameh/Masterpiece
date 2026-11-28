<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Recipe;
use Illuminate\Database\Seeder;

class HealthierMansafSeeder extends Seeder
{
    public function run(): void
    {
        Recipe::query()->where('title', 'Mansaf')->update([
            'calories_per_serving' => null,
            'protein_per_serving' => null,
            'carbs_per_serving' => null,
            'fat_per_serving' => null,
            'fiber_per_serving' => null,
            'nutrition_status' => 'unverified',
            'nutrition_note' => 'Nutrition needs recalculation from weighed ingredients. Jameed and shrak products vary, and the current catalog does not have a reliable matching value for them.',
        ]);

        $recipe = Recipe::query()->updateOrCreate(
            ['title' => 'Lighter Jordanian Mansaf'],
            [
                'category_id' => Category::query()->where('name', 'Jordanian')->value('id'),
                'title_ar' => 'منسف أردني أخف',
                'description' => 'A portion-conscious Mansaf that keeps jameed and shrak while using trimmed lamb, less rice, measured ghee, and nuts as garnish. Serve with a generous fresh salad. Nutrition remains unverified until the exact jameed and bread products are matched to reliable food data.',
                'description_ar' => 'منسف أردني بحصص متوازنة يحافظ على الجميد وخبز الشراك مع لحم غنم قليل الدهن وأرز أقل وكمية محددة من السمن والمكسرات للتزيين. يُقدّم مع سلطة طازجة. القيم الغذائية غير مؤكدة حتى تتوفر بيانات دقيقة للجميد والخبز المستخدمين.',
                'instructions' => implode("\n\n", [
                    'Trim visible fat from the lamb. Simmer it with the onion until tender, skim the surface, and reserve the broth.',
                    'Whisk the soaked jameed with warm broth. Add the lamb and simmer gently until the sauce is hot and well combined.',
                    'Rinse the rice. Measure the ghee into a nonstick pot, stir in the turmeric, rice, and salt, then cook with reserved broth until tender.',
                    'Portion the rice and lamb evenly between six plates. Add a measured serving of jameed sauce and a small piece of shrak to each plate.',
                    'Use toasted almonds and pine nuts as a light garnish. Serve with a large fresh salad; add vegetables to make the meal filling without increasing the rice portion.',
                ]),
                'instructions_ar' => implode("\n\n", [
                    'أزيلي الدهون الظاهرة عن اللحم. اسلقيه مع البصل حتى يطرى، وأزيلي الرغوة واحتفظي بالمرق.',
                    'اخلطي الجميد المنقوع مع مرق دافئ. أضيفي اللحم واتركي الصلصة على نار هادئة حتى تسخن وتمتزج النكهات.',
                    'اغسلي الأرز. قيسي السمن في قدر غير لاصق، ثم أضيفي الكركم والأرز والملح واطهيه بمرق اللحم حتى ينضج.',
                    'وزعي الأرز واللحم بالتساوي على ستة أطباق. أضيفي حصة محددة من صلصة الجميد وقطعة صغيرة من خبز الشراك لكل طبق.',
                    'استخدمي اللوز والصنوبر المحمص للتزيين بكمية قليلة. قدميه مع طبق كبير من السلطة الطازجة، ويمكن زيادة الخضار لتكون الوجبة مشبعة دون زيادة حصة الأرز.',
                ]),
                'preparation_time' => 30,
                'cooking_time' => 110,
                'servings' => 6,
                'calories_per_serving' => null,
                'protein_per_serving' => null,
                'carbs_per_serving' => null,
                'fat_per_serving' => null,
                'fiber_per_serving' => null,
                'nutrition_status' => 'unverified',
                'nutrition_note' => 'Per-serving calories are blank because jameed and shrak vary by product and matching nutrition data is not available yet.',
                'difficulty' => 'hard',
                'source_type' => 'admin',
                'status' => 'published',
            ],
        );

        $ingredients = [
            ['lean lamb, trimmed', 'لحم غنم قليل الدهن', 900], ['jameed', 'جميد', 200],
            ['rice', 'أرز', 300], ['shrak flatbread', 'خبز شراك', 180],
            ['onion', 'بصل', 150], ['ghee', 'سمن', 10], ['turmeric', 'كركم', 3],
            ['salt', 'ملح', 5], ['almonds', 'لوز', 15], ['pine nuts', 'صنوبر', 10], ['parsley', 'بقدونس', 10],
        ];
        foreach ($ingredients as [$name, $nameAr, $grams]) {
            $ingredient = Ingredient::query()->firstOrCreate(
                ['name' => $name],
                [
                    'name_ar' => $nameAr,
                    'calories_per_100g' => null,
                    'protein_per_100g' => null,
                    'carbohydrates_per_100g' => null,
                    'fat_per_100g' => null,
                    'fiber_per_100g' => null,
                    'default_unit' => 'g',
                ],
            );
            $recipe->ingredients()->updateOrCreate(
                ['ingredient_id' => $ingredient->id],
                ['quantity' => $grams, 'quantity_grams' => $grams, 'unit' => 'g', 'notes' => null],
            );
        }
        $recipe->mealTypes()->syncWithoutDetaching(\App\Models\MealType::query()->whereIn('slug', ['lunch', 'dinner'])->pluck('id'));
    }
}
