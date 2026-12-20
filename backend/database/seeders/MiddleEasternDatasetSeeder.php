<?php

namespace Database\Seeders;

use App\Models\Allergy;
use App\Models\Category;
use App\Models\DietaryPreference;
use App\Models\Ingredient;
use App\Models\MealType;
use App\Models\Recipe;
use App\Models\RecipeTranslation;
use App\Models\Tag;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MiddleEasternDatasetSeeder extends Seeder
{
    private array $ingredientTranslations = [
        'all-purpose flour' => 'دقيق متعدد الاستعمالات', 'allspice' => 'بهار حلو', 'baking soda' => 'بيكربونات الصوديوم',
        'black pepper' => 'فلفل أسود', 'broccoli' => 'بروكلي', 'cauliflower' => 'قرنبيط', 'chicken breast' => 'صدر دجاج',
        'chickpeas' => 'حمص', 'chile sauce' => 'صلصة فلفل حار', 'chili powder' => 'مسحوق الفلفل الحار',
        'cinnamon' => 'قرفة', 'cooking oil' => 'زيت نباتي', 'coriander' => 'كزبرة', 'corn oil' => 'زيت الذرة',
        'cornstarch' => 'نشا الذرة', 'cumin' => 'كمون', 'dark soy sauce' => 'صلصة صويا داكنة', 'dried oregano' => 'أوريغانو مجفف',
        'fava beans' => 'فول', 'eggplant' => 'باذنجان', 'olive oil' => 'زيت زيتون', 'parsley' => 'بقدونس',
        'garam masala' => 'غارام ماسالا', 'garlic' => 'ثوم', 'greek yogurt' => 'لبن يوناني', 'plain yogurt' => 'لبن زبادي',
        'green bell pepper' => 'فلفل أخضر حلو', 'lamb' => 'لحم غنم', 'lemon juice' => 'عصير ليمون', 'lemon' => 'ليمون',
        'mint' => 'نعناع', 'onion' => 'بصل', 'paprika' => 'بابريكا', 'red pepper flakes' => 'رقائق فلفل أحمر',
        'lean lamb, trimmed' => 'لحم غنم قليل الدهن',
        'salt' => 'ملح', 'sesame seeds' => 'سمسم', 'sumac' => 'سماق', 'tahini' => 'طحينة', 'tomato paste' => 'معجون طماطم',
        'tomato' => 'طماطم', 'turmeric' => 'كركم', 'water' => 'ماء', 'white sugar' => 'سكر أبيض', 'white vinegar' => 'خل أبيض',
        'whole wheat flour' => 'دقيق قمح كامل', 'yeast' => 'خميرة', 'zaatar' => 'زعتر', 'zucchini' => 'كوسا',
        'rice' => 'أرز', 'bulgur' => 'برغل', 'cilantro' => 'كزبرة خضراء', 'dill' => 'شبت', 'cayenne pepper' => 'فلفل كايين',
        'barbecue sauce' => 'صلصة باربكيو', 'oil' => 'زيت', 'white pepper' => 'فلفل أبيض', 'ground cardamom' => 'هيل مطحون',
        'ground cinnamon' => 'قرفة مطحونة', 'ground turmeric' => 'كركم مطحون', 'ground coriander' => 'كزبرة مطحونة',
        'jameed' => 'جميد', 'shrak flatbread' => 'خبز شراك', 'taboon bread' => 'خبز طابون', 'flatbread' => 'خبز مسطح',
        'pine nuts' => 'صنوبر', 'almonds' => 'لوز', 'ghee' => 'سمن',
        'freekeh' => 'فريكة', 'chicken stock' => 'مرق دجاج', 'bay leaf' => 'ورق غار',
        'walnuts' => 'جوز', 'red bell pepper' => 'فلفل أحمر حلو', 'breadcrumbs' => 'فتات الخبز',
        'aleppo-style pepper' => 'فلفل حلبي', 'pomegranate molasses' => 'دبس الرمان', 'pita' => 'خبز بيتا',
        'butter' => 'زبدة', 'cashews' => 'كاجو', 'celery' => 'كرفس', 'carrots' => 'جزر',
        'harissa' => 'هريسة', 'green lentils' => 'عدس أخضر', 'eggs' => 'بيض', 'bread flour' => 'دقيق خبز',
        'cucumber' => 'خيار', 'tomatoes' => 'طماطم', 'sugar' => 'سكر', 'red chile flakes' => 'رقائق فلفل أحمر',
        'Aleppo pepper' => 'فلفل حلبي', 'Zhoug' => 'زوغ', 'Hawayej' => 'بهارات حوايج',
    ];

    public function run(): void
    {
        DB::transaction(function (): void {
            $this->seedReferenceData();

            $categories = Category::query()->get()->keyBy('name');
            $mealTypes = MealType::query()->get()->keyBy('slug');
            $dietary = DietaryPreference::query()->get()->keyBy('slug');
            $tags = Tag::query()->get()->keyBy('slug');

            $source = json_decode(file_get_contents(database_path('seeders/data/middle_eastern_recipes.json')), true, flags: JSON_THROW_ON_ERROR);
            $records = array_map(fn (array $row): array => [...$row, ...$this->sourceMetadata($row['title'])], $source['recipes']);
            $records[] = $this->mansaf();
            $records[] = $this->lighterMansaf();
            $records[] = $this->musakhan();
            $records[] = $this->freekehDraft();
            $records[] = $this->qidrehDraft();

            foreach ($records as $record) {
                $category = $categories->get($record['category']);
                $nutrition = $record['nutrition'] ?? null;
                $recipe = Recipe::query()->firstOrCreate(
                    ['title' => $record['title']],
                    [
                        'admin_id' => null,
                        'category_id' => $category->id,
                        'title_ar' => $record['title_ar'],
                        'description' => $record['description'],
                        'description_ar' => $record['description_ar'],
                        'instructions' => implode("\n\n", $record['instructions']),
                        'instructions_ar' => implode("\n\n", $record['instructions_ar']),
                        'image' => null,
                        'source_url' => null,
                        'video_url' => null,
                        'preparation_time' => max(1, (int) ($record['preparation_time'] ?? 20)),
                        'cooking_time' => max(1, (int) ($record['cooking_time'] ?? 30)),
                        'servings' => (int) ($record['servings'] ?? 4),
                        'calories_per_serving' => $nutrition['calories'] ?? null,
                        'protein_per_serving' => $nutrition['protein'] ?? null,
                        'carbs_per_serving' => $nutrition['carbs'] ?? null,
                        'fat_per_serving' => $nutrition['fat'] ?? null,
                        'fiber_per_serving' => $nutrition['fiber'] ?? null,
                        'nutrition_status' => $record['nutrition_status'] ?? ($nutrition ? 'estimated' : 'unverified'),
                        'nutrition_note' => $record['nutrition_note'] ?? null,
                        'difficulty' => $record['difficulty'] ?? 'medium',
                        'source_type' => 'admin',
                        // Imported content always starts as a draft. Only a human
                        // administrator can publish it after reviewing the record.
                        'status' => 'draft',
                    ],
                );

                $this->attachIngredients($recipe, $record['ingredients']);
                $recipe->mealTypes()->syncWithoutDetaching(collect($record['meals'])->map(fn (string $slug) => $mealTypes->get($slug)?->id)->filter()->all());
                $recipe->dietaryPreferences()->syncWithoutDetaching(collect($record['dietary'] ?? [])->map(fn (string $slug) => $dietary->get($slug)?->id)->filter()->all());
                $recipe->tags()->syncWithoutDetaching(collect($record['tags'] ?? ['traditional-levantine', 'dataset-import'])->map(fn (string $slug) => $tags->get($slug)?->id)->filter()->all());
                $this->seedRecipeTranslations($recipe, $record);
            }

            $this->seedKaggleRecipes($categories, $mealTypes, $tags);
            $this->seedIngredientNutrition();
        });
    }

    private function seedReferenceData(): void
    {
        $categories = [
            ['Jordanian', 'أردني', 'Traditional dishes from Jordan.', 'أطباق تقليدية من الأردن.'],
            ['Palestinian', 'فلسطيني', 'Traditional dishes from Palestine.', 'أطباق تقليدية من فلسطين.'],
            ['Lebanese', 'لبناني', 'Recipes associated with Lebanese cuisine.', 'وصفات من المطبخ اللبناني.'],
            ['Levantine', 'شامي', 'Shared food traditions from the Levant.', 'أطباق من تراث بلاد الشام.'],
            ['Egyptian', 'مصري', 'Traditional Egyptian dishes.', 'أطباق مصرية تقليدية.'],
            ['Syrian', 'سوري', 'Recipes associated with Syrian cuisine.', 'وصفات من المطبخ السوري.'],
            ['Gulf', 'خليجي', 'Traditional dishes from the Gulf region.', 'أطباق تقليدية من منطقة الخليج.'],
            ['Moroccan', 'مغربي', 'Traditional Moroccan recipes.', 'وصفات مغربية تقليدية.'],
        ];
        foreach ($categories as [$name, $nameAr, $description, $descriptionAr]) {
            Category::query()->firstOrCreate(['name' => $name], ['name_ar' => $nameAr, 'description' => $description, 'description_ar' => $descriptionAr]);
        }

        foreach ([['Breakfast', 'الفطور'], ['Lunch', 'الغداء'], ['Dinner', 'العشاء'], ['Snack', 'وجبة خفيفة'], ['Dessert', 'الحلوى']] as $i => [$name, $nameAr]) {
            MealType::query()->firstOrCreate(['slug' => Str::slug($name)], ['name' => $name, 'name_ar' => $nameAr, 'sort_order' => $i + 1, 'is_active' => true]);
        }

        $preferences = [
            ['Vegan', 'نباتي صرف', 'Contains no animal-derived ingredients.', 'لا يحتوي على مكونات مشتقة من الحيوان.'],
            ['Vegetarian', 'نباتي', 'Contains no meat or fish.', 'لا يحتوي على اللحوم أو الأسماك.'],
            ['Gluten-Free', 'خالٍ من الغلوتين', 'Prepared without gluten-containing ingredients.', 'يُحضّر دون مكونات تحتوي على الغلوتين.'],
            ['Dairy-Free', 'خالٍ من الألبان', 'Prepared without dairy ingredients.', 'يُحضّر دون مكونات الألبان.'],
            ['Nut-Free', 'خالٍ من المكسرات', 'Prepared without tree nuts or peanuts.', 'يُحضّر دون المكسرات أو الفول السوداني.'],
        ];
        foreach ($preferences as [$name, $nameAr, $description, $descriptionAr]) {
            DietaryPreference::query()->firstOrCreate(['slug' => Str::slug($name)], ['name' => $name, 'name_ar' => $nameAr, 'description' => $description, 'description_ar' => $descriptionAr, 'is_active' => true]);
        }

        foreach ([
            ['Sesame', 'سمسم'], ['Wheat', 'قمح'], ['Milk', 'حليب'], ['Egg', 'بيض'], ['Peanuts', 'فول سوداني'],
            ['Tree Nuts', 'مكسرات شجرية'], ['Soy', 'صويا'], ['Fish', 'سمك'], ['Shellfish', 'محار وقشريات'],
        ] as [$name, $nameAr]) {
            Allergy::query()->firstOrCreate(['slug' => Str::slug($name)], ['name' => $name, 'name_ar' => $nameAr, 'is_active' => true]);
        }

        foreach ([
            ['Traditional Levantine', 'شامي تقليدي', '#46654d'], ['Palestinian', 'فلسطيني', '#2b5c45'],
            ['Jordanian', 'أردني', '#38705a'], ['Egyptian', 'مصري', '#b46835'],
            ['Comfort Food', 'طعام منزلي', '#ad8054'], ['Dataset Import', 'مستورد من مجموعة بيانات', '#687a74'],
        ] as [$name, $nameAr, $color]) {
            Tag::query()->firstOrCreate(['slug' => Str::slug($name)], ['name' => $name, 'name_ar' => $nameAr, 'color' => $color, 'is_active' => true]);
        }
    }

    private function sourceMetadata(string $title): array
    {
        $metadata = [
            'Baba Ganoush' => ['title_ar' => 'بابا غنوج', 'category' => 'Levantine', 'description_ar' => 'غموس شامي من الباذنجان المشوي والطحينة والليمون والثوم، ويُقدّم مع الخبز أو الخضار.', 'instructions_ar' => ['سخني الفرن إلى 230 مئوية وادهني صينية بقليل من الزيت.', 'اقسمي الباذنجان وادهني سطحه المقطوع، ثم اشويه والجهة المقطوعة للأسفل حتى يطرى. اتركيه يبرد.', 'استخرجي اللب وصفيه، ثم اخلطيه مع الليمون والطحينة والثوم والكمون والفلفل الحار وزيت الزيتون.', 'أضيفي اللبن والملح وقدميه مع رشة بابريكا.'], 'nutrition' => ['calories' => 180, 'protein' => 4, 'carbs' => 12, 'fat' => 14, 'fiber' => 5], 'meals' => ['snack'], 'dietary' => ['vegetarian'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
            'Real Hummus' => ['title_ar' => 'الحمص بالطحينة', 'category' => 'Levantine', 'description_ar' => 'حمص ناعم بالثوم والطحينة وعصير الليمون، مناسب للتقديم مع الخبز أو الخضار.', 'instructions_ar' => ['افرمي الثوم في الخلاط.', 'أضيفي الحمص مع قليل من ماء السلق والليمون والطحينة والملح، واخلطي حتى يصبح القوام ناعماً.', 'انقليه إلى طبق، وزينيه بزيت الزيتون والفلفل الأسود وحبات الحمص المحفوظة.'], 'nutrition' => ['calories' => 220, 'protein' => 7, 'carbs' => 30, 'fat' => 12, 'fiber' => 6], 'meals' => ['snack'], 'dietary' => ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
            "Lebanese Zaatar (Za'atar) Bread" => ['title_ar' => 'خبز الزعتر اللبناني', 'category' => 'Lebanese', 'description_ar' => 'خبز لبناني مقرمش ممزوج بالزعتر والأعشاب وزيت الزيتون.', 'instructions_ar' => ['سخني الفرن إلى 175 مئوية.', 'اخلطي الماء الدافئ والخميرة والملح والسكر، ثم أضيفي الدقيق والزيوت واعجني حتى تتماسك العجينة. أضيفي الزعتر وامزجيه.', 'شكلي العجينة إلى دوائر صغيرة ورتبيها في صوانٍ.', 'اخبزيها نحو 25 دقيقة حتى يصبح لونها ذهبياً خفيفاً.'], 'nutrition' => null, 'meals' => ['breakfast', 'snack'], 'dietary' => ['vegan', 'vegetarian', 'dairy-free'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 8],
            'Labneh (Lebanese Cream Cheese)' => ['title_ar' => 'اللبنة اللبنانية', 'category' => 'Lebanese', 'description_ar' => 'لبنة لبنانية كثيفة تُحضّر بتصفية اللبن وتُقدّم مع زيت الزيتون.', 'instructions_ar' => ['بطني مصفاة بقطعة قماش نظيفة.', 'اخلطي اللبن والملح واسكبيه في القماش. ضعي المصفاة فوق وعاء واتركي اللبن يصفى في الثلاجة 24 ساعة.', 'انقلي اللبنة إلى وعاء وامزجيها بزيت الزيتون، ثم احفظيها مبردة.'], 'nutrition' => ['calories' => 180, 'protein' => 8, 'carbs' => 18, 'fat' => 12, 'fiber' => 0], 'meals' => ['breakfast', 'snack'], 'dietary' => ['vegetarian', 'gluten-free'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 8],
            'Tabbouleh' => ['title_ar' => 'التبولة', 'category' => 'Lebanese', 'description_ar' => 'سلطة شامية منعشة من البقدونس والطماطم والنعناع والبرغل والليمون.', 'instructions_ar' => ['ضعي البرغل في وعاء وأضيفي الماء المغلي. غطيه ساعة ثم صفي الماء الزائد.', 'اخلطي الطماطم والبصل والبقدونس والنعناع وعصير الليمون وزيت الزيتون والملح.', 'أضيفي البرغل وامزجي المكونات ثم قدمي السلطة.'], 'nutrition' => ['calories' => 150, 'protein' => 3, 'carbs' => 15, 'fat' => 10, 'fiber' => 3], 'meals' => ['lunch'], 'dietary' => ['vegan', 'vegetarian', 'dairy-free'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
            "Chef John's Falafel" => ['title_ar' => 'فلافل الحمص', 'category' => 'Levantine', 'description_ar' => 'أقراص فلافل مقرمشة من الحمص المجفف والأعشاب والثوم والتوابل.', 'instructions_ar' => ['انقعي الحمص المجفف في ماء بارد من 12 إلى 24 ساعة ثم صفيه.', 'اطحني الحمص مع البصل والبقدونس والثوم والدقيق والليمون والكمون والكزبرة والملح وبيكربونات الصوديوم والفلفل.', 'غطي الخليط وضعيه في الثلاجة ساعة أو ساعتين، ثم شكليه إلى كرات.', 'اقلي الكرات على دفعات في زيت ساخن حتى تتحمر وتصبح مقرمشة.'], 'nutrition' => null, 'meals' => ['lunch', 'dinner'], 'dietary' => ['vegan', 'vegetarian', 'dairy-free'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
            'Maqluba (Arabic Rice Dish)' => ['title_ar' => 'المقلوبة', 'category' => 'Palestinian', 'description_ar' => 'طبق أرز عربي مقلوب بطبقاته من اللحم والخضار والأرز، ويُقدّم مع اللبن.', 'instructions_ar' => ['اغلي الماء مع البصل والثوم والقرفة والكركم والبهارات والملح والفلفل. أضيفي اللحم واطهيه حتى يطرى، ثم احتفظي بالمرق.', 'حمري شرائح الباذنجان والكوسا والقرنبيط والبروكلي بالزيت وصفيها.', 'رتبي اللحم والخضار في قدر، ثم أضيفي الأرز واسكبي المرق حتى يغطي المكونات.', 'غطي القدر واطهي على نار هادئة حتى ينضج الأرز ويمتص السائل. اقلبي القدر فوق طبق كبير وقدميه مع اللبن.'], 'nutrition' => null, 'meals' => ['lunch', 'dinner'], 'dietary' => [], 'tags' => ['traditional-levantine', 'palestinian', 'dataset-import'], 'servings' => 4],
            'Authentic Lebanese Fattoush' => ['title_ar' => 'الفتوش اللبناني', 'category' => 'Lebanese', 'description_ar' => 'سلطة لبنانية مع السماق والليمون والخضار الطازجة وخبز محمص.', 'instructions_ar' => ['اخلطي الماء والنشا في قدر صغير على نار متوسطة حتى يثخن المزيج.', 'ارفعيه عن النار وأضيفي الليمون والثوم والسماق والملح والفلفل، ثم بردي الصلصة.', 'اخلطي الخس والطماطم والفلفل والخيار والبقلة والبصل الأخضر والجرجير والبقدونس والنعناع.', 'أضيفي الصلصة والخبز المحمص وقلبي السلطة قبل التقديم.'], 'nutrition' => ['calories' => 170, 'protein' => 3, 'carbs' => 18, 'fat' => 8, 'fiber' => 4], 'meals' => ['lunch'], 'dietary' => ['vegan', 'vegetarian', 'dairy-free'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
            'Middle Eastern Kibbeh' => ['title_ar' => 'الكبة الشامية', 'category' => 'Levantine', 'description_ar' => 'كبة من البرغل والنعناع ولحم الضأن المتبل، تُشكّل أقراصاً وتُطهى حتى تتحمر.', 'instructions_ar' => ['غطي البرغل بالماء وسخنيه قليلاً حتى يمتص الماء، ثم اتركيه يبرد.', 'افرمي النعناع مع البصل وامزجيهما مع البرغل والكمون والبهار الحلو والملح والفلفل.', 'أضيفي لحم الضأن وامزجي جيداً، ثم شكلي الخليط إلى أقراص صغيرة.', 'سخني الزيت في مقلاة واطهي الأقراص حتى تتحمر وتنضج من الجانبين.'], 'nutrition' => ['calories' => 260, 'protein' => 8, 'carbs' => 22, 'fat' => 14, 'fiber' => 2], 'meals' => ['lunch', 'dinner'], 'dietary' => [], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
            'Lebanese Chicken Shawarma' => ['title_ar' => 'شاورما الدجاج اللبنانية', 'category' => 'Lebanese', 'description_ar' => 'شرائح دجاج متبلة باللبن والليمون والثوم والتوابل ثم مشوية في الفرن.', 'instructions_ar' => ['اخفقي اللبن والليمون وزيت الزيتون ومعجون الطماطم والثوم والكمون والكزبرة والملح والفلفل ورقائق الفلفل.', 'أضيفي الدجاج وقلبيه في التتبيلة، ثم غطيه وضعيه في الثلاجة 8 ساعات أو طوال الليل.', 'سخني شواية الفرن ورتبي الدجاج في طبقة واحدة على صينية الشوي.', 'اشوي الدجاج مع تقليبه مرة حتى ينضج تماماً وتصبح عصارته صافية.'], 'nutrition' => ['calories' => 550, 'protein' => 28, 'carbs' => 50, 'fat' => 24, 'fiber' => 2], 'meals' => ['lunch', 'dinner'], 'dietary' => ['gluten-free'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
            'Finest Arabic Chicken Shawarma Sandwich' => ['title_ar' => 'ساندويتش شاورما الدجاج العربي', 'category' => 'Levantine', 'description_ar' => 'ساندويتش شاورما دجاج متبل مع صلصة اللبن والطحينة والخضار والمخلل داخل خبز عربي.', 'instructions_ar' => ['اخلطي اللبن وصلصة الفلفل والخل وصلصة الباربكيو والصويا والثوم والفلفل والقرفة، ثم أضيفي الدجاج واتركيه يتبل.', 'حضري الصلصة بخلط اللبن والطحينة والليمون والثوم والفلفل والملح.', 'اطهي الدجاج في مقلاة ساخنة حتى ينضج تماماً.', 'حمصي خبز البيتا، وادهنيه بالصلصة، ثم أضيفي الدجاج والملفوف والبصل والمخلل ولفيه.'], 'nutrition' => null, 'meals' => ['lunch', 'dinner'], 'dietary' => [], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
            "Ta'ameya (Egyptian Falafel)" => ['title_ar' => 'الطعمية المصرية', 'category' => 'Egyptian', 'description_ar' => 'طعمية مصرية من الفول المجفف والأعشاب والثوم والكزبرة، تُغطى بالسمسم وتُقلى.', 'instructions_ar' => ['انقعي الفول المجفف في الماء من 8 ساعات إلى ليلة كاملة ثم صفيه.', 'اطحني الفول مع البصل والبقدونس والكزبرة الخضراء والشبت والثوم والكمون والكزبرة والملح حتى يصبح الخليط كالعجين.', 'حمصي السمسم في مقلاة جافة ثم انقليه إلى طبق.', 'شكلي خليط الفول إلى كرات ومرريها في السمسم، ثم اقليها على دفعات حتى تصبح ذهبية.'], 'nutrition' => ['calories' => 280, 'protein' => 12, 'carbs' => 30, 'fat' => 15, 'fiber' => 6], 'meals' => ['breakfast', 'lunch'], 'dietary' => ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'], 'tags' => ['egyptian', 'dataset-import'], 'servings' => 4],
            'Shish Tawook Grilled Chicken' => ['title_ar' => 'شيش طاووق', 'category' => 'Levantine', 'description_ar' => 'أسياخ دجاج متبلة باللبن والليمون والثوم والأعشاب والتوابل ومشوية مع الخضار.', 'instructions_ar' => ['اخلطي اللبن والليمون والزيت والثوم ومعجون الطماطم والملح والأوريغانو والفلفل والبهارات.', 'أضيفي الدجاج وقلبيه بالتتبيلة، ثم غطيه واتركيه في الثلاجة أربع ساعات.', 'سخني الشواية وادهني الشبك بالزيت، ثم ضعي الدجاج والبصل والفلفل في الأسياخ.', 'اشوي الأسياخ حتى يتحمر الدجاج وينضج تماماً، ثم رشي البقدونس وقدميه.'], 'nutrition' => ['calories' => 360, 'protein' => 30, 'carbs' => 10, 'fat' => 14, 'fiber' => 1], 'meals' => ['lunch', 'dinner'], 'dietary' => ['gluten-free'], 'tags' => ['traditional-levantine', 'dataset-import'], 'servings' => 4],
        ];

        if (! isset($metadata[$title])) {
            throw new \RuntimeException("No bilingual seeding metadata configured for {$title}.");
        }

        return $metadata[$title];
    }

    private function attachIngredients(Recipe $recipe, array $sourceIngredients): void
    {
        foreach ($sourceIngredients as $sourceLine) {
            [$quantity, $unit, $ingredientName] = $this->parseIngredient($sourceLine);
            $arabicName = $this->ingredientTranslations[$ingredientName] ?? $ingredientName;
            $ingredient = Ingredient::query()->firstOrCreate(
                ['name' => $ingredientName],
                [
                    'name_ar' => $arabicName,
                    'calories_per_100g' => null,
                    'protein_per_100g' => null,
                    'carbohydrates_per_100g' => null,
                    'fat_per_100g' => null,
                    'fiber_per_100g' => null,
                    'default_unit' => $unit,
                ],
            );

            $recipe->ingredients()->firstOrCreate(
                ['ingredient_id' => $ingredient->id],
                [
                    'quantity' => $quantity,
                    'quantity_grams' => in_array(strtolower($unit), ['g', 'gram', 'grams']) ? $quantity : (in_array(strtolower($unit), ['kg', 'kilogram', 'kilograms']) ? $quantity * 1000 : null),
                    'unit' => $unit,
                    'notes' => $sourceLine,
                ],
            );
        }
    }

    /** @return array{float, string, string} */
    private function parseIngredient(string $source): array
    {
        $line = trim($source);
        $quantity = 1.0;

        if (preg_match('/^\s*(\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞⅙⅚])(?:\s+(\d+\/\d+|[¼½¾⅓⅔⅛⅜⅝⅞⅙⅚]))?\s*(.*)$/u', $line, $match)) {
            $quantity = $this->fraction($match[1]);
            if (! empty($match[2])) {
                if (str_contains($match[2], '/')) {
                    [$numerator, $denominator] = array_map('floatval', explode('/', $match[2]));
                    $quantity += $denominator > 0 ? $numerator / $denominator : 0;
                } else {
                    $quantity += $this->fraction($match[2]);
                }
            }
            $line = $match[3];
        }

        // A range such as "1/2 to 1 teaspoon" is represented by its lower
        // bound in the numeric column; the original full range stays in notes.
        $line = preg_replace('/^to\s+(?:\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞⅙⅚])\s*/u', '', $line) ?? $line;

        $line = preg_replace('/\([^)]*\)/u', ' ', $line) ?? $line;
        // Keep descriptive commas (for example "skinless, boneless chicken").
        // Only remove optional alternatives and serving notes at the end.
        $line = preg_replace('/,\s*(?:or\b.*|to taste\b.*)$/i', '', $line) ?? $line;
        if (! preg_match('/\b(?:long[ -]grain|jasmine)\s+rice\b/i', $line)) {
            $line = trim(preg_split('/\s+or\s+/i', $line)[0]);
        }
        $units = ['milliliters', 'milliliter', 'liters', 'liter', 'tablespoons', 'tablespoon', 'tbsp.', 'tbsp', 'teaspoons', 'teaspoon', 'tsp.', 'tsp', 'cups', 'cup', 'kilograms', 'kilogram', 'kg', 'grams', 'gram', 'g', 'pounds', 'pound', 'ounces', 'ounce', 'oz', 'ml', 'l', 'quarts', 'quart', 'packages', 'package', 'containers', 'container', 'stalks', 'stalk', 'cloves', 'clove', 'bunches', 'bunch', 'pinches', 'pinch', 'flatbreads', 'flatbread', 'pieces', 'piece', 'cans', 'can'];
        $unit = preg_match('/\bto taste\s*$/i', $line) ? 'to taste' : 'piece';
        if ($unit === 'to taste') $line = preg_replace('/\bto taste\s*$/i', '', $line) ?? $line;
        foreach ($units as $candidate) {
            if (preg_match('/^'.preg_quote($candidate, '/').'\s+(.*)$/i', $line, $m)) {
                $unit = $candidate;
                $line = $m[1];
                break;
            }
        }

        return [$quantity, $unit, $this->normalizeIngredient($line)];
    }

    private function normalizeIngredient(string $raw): string
    {
        $text = Str::lower($raw);
        $rules = [
            '/harissa/' => 'harissa', '/english hothouse cucumber|cucumbers?/' => 'cucumber',
            '/baking soda|bicarbonate of soda/' => 'baking soda', '/chile sauce|chili sauce/' => 'chile sauce',
            '/garbanzo beans|chickpeas?/' => 'chickpeas', '/fava beans?/' => 'fava beans', '/eggplant/' => 'eggplant',
            '/lemon juice/' => 'lemon juice', '/lemon/' => 'lemon', '/tahini/' => 'tahini', '/garlic/' => 'garlic',
            '/olive oil|extra-virgin/' => 'olive oil', '/corn oil/' => 'corn oil', '/vegetable oil|cooking oil/' => 'cooking oil',
            '/plain yogurt/' => 'plain yogurt', '/greek yogurt/' => 'greek yogurt', '/yogurt/' => 'plain yogurt',
            '/ground cumin|cumin/' => 'cumin', '/coriander/' => 'coriander', '/allspice/' => 'allspice',
            '/black pepper/' => 'black pepper', '/white pepper/' => 'white pepper', '/red pepper flakes|red chile powder|cayenne/' => 'red pepper flakes',
            '/paprika/' => 'paprika', '/cinnamon/' => 'cinnamon', '/turmeric/' => 'turmeric', '/cardamom/' => 'ground cardamom',
            '/garam masala/' => 'garam masala', '/cornstarch/' => 'cornstarch', '/sumac/' => 'sumac', '/za.?atar/' => 'zaatar',
            '/shrak/' => 'shrak flatbread', '/taboon/' => 'taboon bread', '/flatbread|bread/' => 'flatbread',
            '/pine nuts/' => 'pine nuts', '/almonds?/' => 'almonds', '/ghee/' => 'ghee', '/jameed/' => 'jameed',
            '/flat-leaf parsley|parsley/' => 'parsley', '/cilantro|fresh coriander/' => 'cilantro', '/mint/' => 'mint', '/dill/' => 'dill',
            '/red bell peppers?/' => 'red bell pepper', '/green bell peppers?/' => 'green bell pepper', '/bell peppers?/' => 'bell pepper',
            '/walnuts?/' => 'walnuts', '/bread ?crumbs?/' => 'breadcrumbs', '/pomegranate molasses/' => 'pomegranate molasses',
            '/cashews?/' => 'cashews', '/eggs?/' => 'eggs', '/butter/' => 'butter', '/celery/' => 'celery', '/carrots?/' => 'carrots',
            '/aleppo|maras pepper/' => 'Aleppo pepper', '/zhoug/' => 'Zhoug', '/hawayej|hawayei/' => 'Hawayej', '/pita/' => 'pita',
            '/green bell pepper|bell pepper/' => 'green bell pepper', '/onion/' => 'onion', '/tomato paste/' => 'tomato paste', '/tomatoes?/' => 'tomato',
            '/broccoli/' => 'broccoli', '/cauliflower/' => 'cauliflower', '/zucchini/' => 'zucchini', '/chicken breast/' => 'chicken breast',
            '/lean lamb/' => 'lean lamb, trimmed', '/lamb/' => 'lamb', '/bulgur/' => 'bulgur', '/long[ -]grain.*rice|jasmine rice|rice/' => 'rice', '/water/' => 'water', '/yeast/' => 'yeast', '/chicken/' => 'chicken breast',
            '/white sugar|sugar/' => 'white sugar', '/whole wheat flour/' => 'whole wheat flour', '/flour/' => 'all-purpose flour',
            '/sesame seeds?/' => 'sesame seeds', '/white vinegar|vinegar/' => 'white vinegar', '/soy sauce/' => 'dark soy sauce',
            '/barbeque sauce|barbecue sauce/' => 'barbecue sauce', '/oregano/' => 'dried oregano', '/salt/' => 'salt', '/oil/' => 'oil',
            '/freekeh|farik/' => 'freekeh', '/chicken stock|chicken broth/' => 'chicken stock', '/bay leaf|bay leaves/' => 'bay leaf',
        ];
        foreach ($rules as $pattern => $name) {
            if (preg_match($pattern, $text)) {
                return $name;
            }
        }

        $clean = trim(preg_replace('/\b(fresh|chopped|diced|minced|ground|finely|large|small|medium|ripe|to taste|as needed|optional)\b/i', '', $text) ?? $text);

        return $clean !== '' ? Str::headline($clean) : 'Mixed seasoning';
    }

    /** Apply sourced per-100 g values while leaving unverified ingredients blank. */
    private function seedIngredientNutrition(): void
    {
        $path = database_path('seeders/data/ingredient_nutrition_usda.json');
        $dataset = json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);

        foreach ($dataset['records'] as $record) {
            $names = Str::lower($record['name']) === 'eggs' ? ['egg', 'eggs'] : [Str::lower($record['name'])];
            foreach (Ingredient::query()->whereIn(DB::raw('LOWER(name)'), $names)->get() as $ingredient) {
                $changed = false;
                foreach ($record['nutrition'] as $field => $value) {
                    if ($ingredient->{$field} === null) {
                        $ingredient->{$field} = $value;
                        $changed = true;
                    }
                }
                if ($changed) $ingredient->save();
            }
        }
    }

    private function seedKaggleRecipes($categories, $mealTypes, $tags): void
    {
        $path = database_path('seeders/data/kaggle_levantine_recipes.json');
        if (! is_file($path)) {
            return;
        }

        $dataset = json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
        foreach ($dataset['recipes'] as $record) {
            $category = $categories->get($record['category']) ?? Category::query()->where('name', $record['category'])->firstOrFail();
            $recipe = Recipe::query()->firstOrCreate(
                ['title' => $record['title']],
                [
                    'admin_id' => null,
                    'category_id' => $category->id,
                    'title_ar' => $record['title_ar'],
                    'description' => $record['description'],
                    'description_ar' => $record['description_ar'],
                    'instructions' => $record['instructions'],
                    'instructions_ar' => implode("\n\n", $record['instructions_ar']),
                    'image' => $record['image'],
                    'source_url' => $record['source_url'],
                    'video_url' => $record['video_url'] ?? null,
                    'preparation_time' => $record['preparation_time'],
                    'cooking_time' => $record['cooking_time'],
                    'servings' => $record['servings'],
                    'calories_per_serving' => null,
                    'protein_per_serving' => null,
                    'carbs_per_serving' => null,
                    'fat_per_serving' => null,
                    'fiber_per_serving' => null,
                    'difficulty' => $record['difficulty'],
                    'source_type' => 'admin',
                    'status' => 'draft',
                ],
            );

            $this->attachIngredients($recipe, $record['ingredients']);
            $recipe->mealTypes()->syncWithoutDetaching(collect($record['meal_types'])->map(fn (string $slug) => $mealTypes->get($slug)?->id)->filter()->all());
            $recipe->tags()->syncWithoutDetaching(collect($record['tags'])->map(fn (string $slug) => $tags->get($slug)?->id)->filter()->all());
            $this->seedRecipeTranslations($recipe, $record);
        }
    }

    private function seedRecipeTranslations(Recipe $recipe, array $record): void
    {
        $englishInstructions = $record['instructions'] ?? '';
        $arabicInstructions = $record['instructions_ar'] ?? '';
        $contents = [
            'en' => [
                'title' => $record['title'],
                'description' => $record['description'] ?? null,
                'instructions' => is_array($englishInstructions) ? implode("\n\n", $englishInstructions) : $englishInstructions,
                'nutrition_note' => $record['nutrition_note'] ?? null,
            ],
            'ar' => [
                'title' => $record['title_ar'] ?? null,
                'description' => $record['description_ar'] ?? null,
                'instructions' => is_array($arabicInstructions) ? implode("\n\n", $arabicInstructions) : $arabicInstructions,
                'nutrition_note' => null,
            ],
        ];

        foreach ($contents as $locale => $content) {
            $hash = RecipeTranslation::hashContent($content);
            $translation = RecipeTranslation::query()->firstOrCreate(
                ['recipe_id' => $recipe->id, 'locale' => $locale],
                [
                    ...$content,
                    'status' => 'draft',
                    'content_source' => 'manual',
                    'source_locale' => null,
                    'content_hash' => $hash,
                    'source_content_hash' => $hash,
                    'source_content_snapshot' => $content,
                    'review_notes' => 'Seeded bilingual source content; review before approval or publication.',
                ],
            );

            foreach ($recipe->ingredients()->orderBy('id')->get() as $line) {
                $unit = trim((string) $line->unit);
                $unitLabel = $locale === 'ar' ? ($this->arabicUnits()[Str::lower($unit)] ?? $unit) : $unit;
                $translation->ingredientUnits()->firstOrCreate(
                    ['recipe_ingredient_id' => $line->id],
                    ['unit_label' => $unitLabel],
                );
            }
        }
    }

    private function arabicUnits(): array
    {
        return [
            'g' => 'غرام', 'gram' => 'غرام', 'grams' => 'غرام',
            'kg' => 'كيلوغرام', 'kilogram' => 'كيلوغرام', 'kilograms' => 'كيلوغرام',
            'ml' => 'ملليلتر', 'milliliter' => 'ملليلتر', 'milliliters' => 'ملليلتر',
            'l' => 'لتر', 'liter' => 'لتر', 'liters' => 'لتر',
            'cup' => 'كوب', 'cups' => 'أكواب', 'tablespoon' => 'ملعقة كبيرة', 'tablespoons' => 'ملاعق كبيرة', 'tbsp' => 'ملعقة كبيرة', 'tbsp.' => 'ملعقة كبيرة',
            'teaspoon' => 'ملعقة صغيرة', 'teaspoons' => 'ملاعق صغيرة', 'tsp' => 'ملعقة صغيرة', 'tsp.' => 'ملعقة صغيرة',
            'piece' => 'قطعة', 'pieces' => 'قطع', 'clove' => 'فص', 'cloves' => 'فصوص',
            'can' => 'علبة', 'cans' => 'علب', 'pinch' => 'رشة', 'pinches' => 'رشات', 'to taste' => 'حسب الرغبة',
        ];
    }

    private function fraction(string $value): float
    {
        if (str_contains($value, '/')) {
            [$numerator, $denominator] = array_map('floatval', explode('/', $value, 2));

            return $denominator > 0 ? $numerator / $denominator : 0;
        }

        return match ($value) {
            '¼' => 0.25, '½' => 0.5, '¾' => 0.75, '⅓' => 1 / 3, '⅔' => 2 / 3,
            '⅛' => 0.125, '⅜' => 0.375, '⅝' => 0.625, '⅞' => 0.875,
            '⅙' => 1 / 6, '⅚' => 5 / 6,
            default => (float) $value,
        };
    }

    private function freekehDraft(): array
    {
        return [
            'title' => 'Jordanian Freekeh with Chicken', 'title_ar' => 'فريكة أردنية بالدجاج', 'category' => 'Jordanian',
            'description' => 'A comforting Jordanian-style freekeh pilaf with chicken, warm spices, and toasted nuts.',
            'description_ar' => 'طبق فريكة أردني دافئ مع الدجاج والبهارات الشرقية والمكسرات المحمصة.',
            'preparation_time' => 20, 'cooking_time' => 60, 'servings' => 4, 'difficulty' => 'medium', 'nutrition' => null,
            'status' => 'draft', 'meals' => ['lunch', 'dinner'], 'dietary' => [],
            'tags' => ['traditional-levantine', 'jordanian', 'dataset-import'],
            'ingredients' => [
                '600 g chicken breast', '300 g freekeh', '1 large onion', '2 tablespoons olive oil',
                '750 ml chicken stock', '1 teaspoon allspice', '0.5 teaspoon cinnamon', '1 teaspoon salt',
                '0.5 teaspoon black pepper', '30 g almonds',
            ],
            'instructions' => [
                'Rinse the freekeh well and drain it. Season the chicken with salt, pepper, and half of the allspice.',
                'Brown the chicken in olive oil, then add the onion and cook until softened. Add the remaining allspice and cinnamon.',
                'Stir in the freekeh and chicken stock. Cover and simmer gently until the freekeh is tender and the chicken is cooked through.',
                'Toast the almonds separately, fluff the freekeh, and serve topped with the chicken and almonds.',
            ],
            'instructions_ar' => [
                'اغسلي الفريكة جيداً وصفيها. تبّلي الدجاج بالملح والفلفل ونصف كمية البهار الحلو.',
                'حمّري الدجاج بزيت الزيتون، ثم أضيفي البصل واطهيه حتى يلين. أضيفي بقية البهار الحلو والقرفة.',
                'أضيفي الفريكة ومرق الدجاج. غطي القدر واتركيه على نار هادئة حتى تلين الفريكة وينضج الدجاج.',
                'حمّصي اللوز في مقلاة منفصلة، ثم قلّبي الفريكة بالشوكة وقدميها مع الدجاج واللوز.',
            ],
        ];
    }

    private function qidrehDraft(): array
    {
        return [
            'title' => 'Palestinian Qidreh', 'title_ar' => 'القدرة الفلسطينية', 'category' => 'Palestinian',
            'description' => 'A draft version of Palestinian qidreh, a celebratory pot of rice, chickpeas, meat, and fragrant spices.',
            'description_ar' => 'مسودة لوصفة القدرة الفلسطينية، طبق مناسبات من الأرز والحمص واللحم والبهارات العطرية.',
            'preparation_time' => 25, 'cooking_time' => 100, 'servings' => 6, 'difficulty' => 'hard', 'nutrition' => null,
            'status' => 'draft', 'meals' => ['lunch', 'dinner'], 'dietary' => [],
            'tags' => ['traditional-levantine', 'palestinian', 'dataset-import'],
            'ingredients' => [
                '700 g lamb', '350 g rice', '250 g chickpeas', '1 large onion', '6 cloves garlic',
                '1 teaspoon cumin', '0.5 teaspoon ground cardamom', '0.5 teaspoon cinnamon',
                '2 tablespoons ghee', '1 liter water', '1 teaspoon salt', '0.5 teaspoon black pepper',
            ],
            'instructions' => [
                'If using dried chickpeas, soak them overnight and cook until nearly tender. Drain before using.',
                'Brown the lamb and onion in ghee. Add garlic, cumin, cardamom, cinnamon, salt, pepper, and water; simmer until the lamb is tender.',
                'Add the chickpeas and rinsed rice. Add hot water or broth as needed, cover, and cook gently until the rice is tender.',
                'Rest the pot covered for 10 minutes, then fluff the rice and serve the meat and chickpeas over it.',
            ],
            'instructions_ar' => [
                'إذا استُخدم الحمص اليابس، انقعيه طوال الليل واسلقيه حتى يقترب من النضج، ثم صفيه.',
                'حمّري اللحم والبصل بالسمن. أضيفي الثوم والكمون والهيل والقرفة والملح والفلفل والماء، واتركي اللحم حتى يطرى.',
                'أضيفي الحمص والأرز المغسول. أضيفي ماءً ساخناً أو مرقاً حسب الحاجة، ثم غطي القدر واطهيه بهدوء حتى ينضج الأرز.',
                'اتركي القدر مغطى 10 دقائق، ثم قلّبي الأرز بالشوكة وقدمي اللحم والحمص فوقه.',
            ],
        ];
    }

    private function mansaf(): array
    {
        return [
            'title' => 'Mansaf', 'title_ar' => 'المنسف الأردني', 'category' => 'Jordanian',
            'description' => 'Jordan’s national dish of lamb cooked in jameed yogurt sauce, served over rice and thin flatbread with toasted nuts.',
            'description_ar' => 'طبق أردني تقليدي من لحم الضأن المطهو بصلصة الجميد، يُقدّم فوق الأرز وخبز الشراك ويُزيّن بالمكسرات المحمصة.',
            'preparation_time' => 30, 'cooking_time' => 120, 'servings' => 6, 'difficulty' => 'hard',
            // Per-serving nutrition is intentionally blank until every recipe
            // ingredient, including product-specific jameed, can be weighed.
            'nutrition' => null,
            'meals' => ['lunch', 'dinner'], 'dietary' => [], 'tags' => ['traditional-levantine', 'jordanian', 'dataset-import'],
            'ingredients' => [
                '1.5 kg lamb shoulder, cut into large pieces', '250 g jameed, soaked and blended', '3 cups long-grain rice',
                '4 pieces shrak flatbread', '1 onion, quartered', '2 tablespoons ghee', '1 teaspoon turmeric',
                '1 teaspoon salt', '0.5 cup almonds, toasted', '0.5 cup pine nuts, toasted', '2 tablespoons chopped parsley',
            ],
            'instructions' => [
                'Simmer the lamb with the onion in water until tender, skimming the surface. Reserve the broth.',
                'Whisk the soaked jameed with warm broth, then simmer the lamb in the jameed sauce until the flavors come together.',
                'Rinse the rice and cook it with ghee, turmeric, salt, and enough reserved broth until tender.',
                'Lay the shrak bread on a large platter, spoon over some jameed sauce, add the rice and lamb, then garnish with toasted almonds, pine nuts, and parsley.',
            ],
            'instructions_ar' => [
                'اسلقي لحم الضأن مع البصل حتى يطرى، مع إزالة الرغوة. احتفظي بالمرق.',
                'اخلطي الجميد المنقوع مع مرق دافئ، ثم أضيفي اللحم واتركيه يغلي بهدوء في الصلصة حتى تمتزج النكهات.',
                'اغسلي الأرز واطهيه مع السمن والكركم والملح وكمية مناسبة من المرق حتى ينضج.',
                'افردي خبز الشراك في طبق واسع، أضيفي قليلاً من صلصة الجميد ثم الأرز واللحم، وزيّني باللوز والصنوبر المحمص والبقدونس.',
            ],
        ];
    }

    private function lighterMansaf(): array
    {
        return [
            'title' => 'Lighter Jordanian Mansaf', 'title_ar' => 'منسف أردني أخف', 'category' => 'Jordanian',
            'description' => 'A portion-conscious Mansaf that keeps jameed and shrak while using trimmed lamb, less rice, measured ghee, and nuts as garnish. Serve with a generous fresh salad. Nutrition remains unverified until the exact jameed and bread products are matched to reliable food data.',
            'description_ar' => 'منسف أردني بحصص متوازنة يحافظ على الجميد وخبز الشراك مع لحم غنم قليل الدهن وأرز أقل وكمية محددة من السمن والمكسرات للتزيين. يُقدّم مع سلطة طازجة. القيم الغذائية غير مؤكدة حتى تتوفر بيانات دقيقة للجميد والخبز المستخدمين.',
            'preparation_time' => 30, 'cooking_time' => 110, 'servings' => 6, 'difficulty' => 'hard',
            'nutrition' => null, 'nutrition_status' => 'unverified',
            'nutrition_note' => 'Per-serving calories are blank because jameed and shrak vary by product and matching nutrition data is not available yet.',
            'status' => 'published', 'meals' => ['lunch', 'dinner'], 'dietary' => [],
            'tags' => ['traditional-levantine', 'jordanian'],
            'ingredients' => [
                '900 g lamb, trimmed lean', '200 g jameed, soaked and blended', '300 g rice',
                '180 g shrak flatbread', '150 g onion', '10 g ghee', '3 g turmeric', '5 g salt',
                '15 g almonds, toasted', '10 g pine nuts, toasted', '10 g parsley',
            ],
            'instructions' => [
                'Trim visible fat from the lamb. Simmer it with the onion until tender, skim the surface, and reserve the broth.',
                'Whisk the soaked jameed with warm broth. Add the lamb and simmer gently until the sauce is hot and well combined.',
                'Rinse the rice. Measure the ghee into a nonstick pot, stir in the turmeric, rice, and salt, then cook with reserved broth until tender.',
                'Portion the rice and lamb evenly between six plates. Add a measured serving of jameed sauce and a small piece of shrak to each plate.',
                'Use the toasted almonds and pine nuts as a light garnish. Serve with a large fresh salad; add vegetables to make the meal filling without increasing the rice portion.',
            ],
            'instructions_ar' => [
                'أزيلي الدهون الظاهرة عن اللحم. اسلقيه مع البصل حتى يطرى، وأزيلي الرغوة واحتفظي بالمرق.',
                'اخلطي الجميد المنقوع مع مرق دافئ. أضيفي اللحم واتركي الصلصة على نار هادئة حتى تسخن وتمتزج النكهات.',
                'اغسلي الأرز. قيسي السمن في قدر غير لاصق، ثم أضيفي الكركم والأرز والملح واطهيه بمرق اللحم حتى ينضج.',
                'وزعي الأرز واللحم بالتساوي على ستة أطباق. أضيفي حصة محددة من صلصة الجميد وقطعة صغيرة من خبز الشراك لكل طبق.',
                'استخدمي اللوز والصنوبر المحمص للتزيين بكمية قليلة. قدميه مع طبق كبير من السلطة الطازجة، ويمكن زيادة الخضار لتكون الوجبة مشبعة دون زيادة حصة الأرز.',
            ],
        ];
    }

    private function musakhan(): array
    {
        return [
            'title' => 'Musakhan', 'title_ar' => 'المسخّن الفلسطيني', 'category' => 'Palestinian',
            'description' => 'A Palestinian classic of sumac-seasoned chicken and slow-cooked onions served over taboon or flatbread.',
            'description_ar' => 'طبق فلسطيني تقليدي من الدجاج والبصل المطهو بزيت الزيتون والسماق، يُقدّم فوق خبز الطابون.',
            'preparation_time' => 25, 'cooking_time' => 75, 'servings' => 4, 'difficulty' => 'medium', 'nutrition' => null,
            'meals' => ['lunch', 'dinner'], 'dietary' => [], 'tags' => ['traditional-levantine', 'palestinian', 'dataset-import'],
            'ingredients' => [
                '1.2 kg chicken pieces', '4 large onions, thinly sliced', '0.5 cup olive oil', '3 tablespoons sumac',
                '1 teaspoon allspice', '0.5 teaspoon black pepper', '1 teaspoon salt', '4 taboon flatbreads', '0.5 cup pine nuts, toasted',
            ],
            'instructions' => [
                'Season the chicken with salt, pepper, and allspice. Roast at 200°C until fully cooked and golden.',
                'Cook the sliced onions slowly in olive oil until soft and sweet. Stir in the sumac and a little of the roasting juices.',
                'Warm the flatbread and spoon the sumac onions and olive oil over it. Add the chicken and toasted pine nuts, then serve warm.',
            ],
            'instructions_ar' => [
                'تبّلي الدجاج بالملح والفلفل والبهار الحلو، ثم اشويه على حرارة 200 مئوية حتى ينضج ويحمر.',
                'اطهي البصل ببطء في زيت الزيتون حتى يطرى ويصبح حلواً، ثم أضيفي السماق وقليلاً من عصارة الدجاج.',
                'دفئي الخبز ووزعي فوقه البصل بالسماق وزيت الزيتون، ثم أضيفي الدجاج والصنوبر المحمص وقدميه ساخناً.',
            ],
        ];
    }
}
