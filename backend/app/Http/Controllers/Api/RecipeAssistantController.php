<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ingredient;
use App\Models\MealType;
use App\Models\Recipe;
use App\Models\RecipeAssistantConversation;
use App\Services\GroqChatService;
use App\Services\RecipeTranslationService;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecipeAssistantController extends Controller
{
    public function search(Request $request, GroqChatService $groq, RecipeTranslationService $presenter): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        $nameField = $locale === 'ar' ? 'name_ar' : 'name';
        $data = $request->validate(['message' => ['required', 'string', 'max:1000']]);
        $message = $this->normalize($data['message']);
        $ingredients = Ingredient::query()->orderBy($nameField)->get(['id', 'name', 'name_ar', 'default_unit']);
        $matchesMessage = function (Ingredient $ingredient) use ($message, $nameField): bool {
            foreach ([$ingredient->{$nameField}] as $label) {
                $label = $this->normalize((string) $label);
                if ($label === '') continue;
                $variants = [$label, $label.'s', $label.'es'];
                if (str_ends_with($label, 'ies')) $variants[] = substr($label, 0, -3).'y';
                elseif (str_ends_with($label, 'es')) $variants[] = substr($label, 0, -2);
                elseif (str_ends_with($label, 's')) $variants[] = substr($label, 0, -1);
                foreach (array_unique($variants) as $variant) {
                    if (str_contains(' '.$message.' ', ' '.$variant.' ')) return true;
                }
            }
            return false;
        };
        $candidates = $ingredients->filter($matchesMessage)->sortByDesc(fn (Ingredient $ingredient) => mb_strlen($this->normalize((string) $ingredient->{$nameField})))->values();
        $matched = collect();
        foreach ($candidates as $candidate) {
            $labels = array_filter([$this->normalize((string) $candidate->{$nameField})]);
            $overlaps = $matched->contains(function (Ingredient $existing) use ($labels, $nameField): bool {
                foreach ($labels as $label) {
                    foreach ([$this->normalize((string) $existing->{$nameField})] as $existingLabel) {
                        if ($existingLabel !== '' && ($existingLabel === $label || str_contains($existingLabel, $label) || str_contains($label, $existingLabel))) return true;
                    }
                }
                return false;
            });
            if (! $overlaps) $matched->push($candidate);
        }

        $remaining = $message;
        foreach ($matched as $ingredient) {
            foreach ([$ingredient->{$nameField}] as $label) {
                $label = $this->normalize((string) $label);
                if ($label !== '') $remaining = str_replace($label, ' ', $remaining);
            }
        }
        $requestedMealTypes = MealType::query()->get(['id','name','name_ar','slug'])->filter(function (MealType $mealType) use ($message, $nameField): bool {
            foreach ([$mealType->{$nameField}, $mealType->slug] as $label) {
                $label = $this->normalize((string)$label);
                if ($label !== '' && str_contains(' '.$message.' ', ' '.$label.' ')) return true;
            }
            return false;
        })->values();
        foreach ($requestedMealTypes as $mealType) {
            foreach ([$mealType->{$nameField}, $mealType->slug] as $label) {
                $label = $this->normalize((string)$label);
                if ($label !== '') $remaining = str_replace($label, ' ', $remaining);
            }
        }
        $allergyPrefixes = ['allergic to', 'allergy to', 'allergies to', 'intolerant to', 'حساسية من', 'حساسية تجاه'];
        $allergyIngredients = $candidates->filter(function (Ingredient $ingredient) use ($message, $allergyPrefixes, $nameField): bool {
            foreach ([$ingredient->{$nameField}] as $label) {
                $label = $this->normalize((string) $label);
                if ($label === '') continue;
                $variants = [$label, $label.'s', $label.'es'];
                if (str_ends_with($label, 'ies')) $variants[] = substr($label, 0, -3).'y';
                elseif (str_ends_with($label, 'es')) $variants[] = substr($label, 0, -2);
                elseif (str_ends_with($label, 's')) $variants[] = substr($label, 0, -1);
                foreach ($allergyPrefixes as $prefix) {
                    foreach (array_unique($variants) as $variant) {
                        if (str_contains(' '.$message.' ', ' '.$prefix.' '.$variant.' ')) return true;
                    }
                }
            }
            return false;
        })->values();
        $stopWords = ['i','im','m','am','me','my','we','have','with','want','need','find','search','show','suggest','recommend','recipe','recipes','dish','dishes','cook','make','can','using','from','the','a','an','for','please','and','or','of','to','but','what','eat','allergic','allergy','allergies','intolerant','compare','comparison','between','two','vs','versus','difference','differences','عندي','لدي','اريد','أريد','ابحث','عن','وصفة','وصفات','طبق','اطبخ','مع','من','في','ما','هو','هي','قارن','مقارنة','بين'];
        $stopWords = array_merge($stopWords, ['calorie','calories','kcal','protein','carbohydrate','carbohydrates','carbs','fat','fats','fiber','under','below','less','than','more','over','at','least','maximum','max','minimum','min','grams','gram','g','حساسية','تجاه','ماذا','يمكنني','آكل','أكل']);
        $terms = array_values(array_filter(explode(' ', $remaining), fn (string $word) => mb_strlen($word) > 1 && ! in_array($word, $stopWords, true) && ! ctype_digit($word)));
        $calorieMax = preg_match('/(?:under|below|less than|أقل من)\s*(\d+)/iu', $message, $calMatch) ? (int)$calMatch[1] : null;
        $calorieMin = preg_match('/(?:over|above|more than|at least|أكثر من)\s*(\d+)/iu', $message, $calMatch) ? (int)$calMatch[1] : null;
        $proteinMin = preg_match('/(?:at least|minimum|min|more than|over)\s*(\d+(?:\.\d+)?)\s*(?:g|grams)?\s*protein/iu', $message, $proteinMatch) ? (float)$proteinMatch[1] : null;
        $phrase = trim(implode(' ', $terms));
        $allergyIds = $allergyIngredients->pluck('id')->all();
        $ingredientIds = $matched->reject(fn (Ingredient $ingredient) => in_array($ingredient->id, $allergyIds, true))->pluck('id')->all();

        $query = Recipe::query()->where('status', 'published')
            ->whereHas('translations', fn ($q) => $q->where('locale', $locale)->where('status', 'approved'))
            ->with(['translations' => fn ($q) => $q->where('locale', $locale)->where('status', 'approved')->with('ingredientUnits'), 'category', 'ingredients.ingredient', 'mealTypes', 'dietaryPreferences', 'tags']);
        if ($allergyIds !== [] || $ingredientIds !== [] || $terms !== [] || $requestedMealTypes->isNotEmpty() || $calorieMax !== null || $calorieMin !== null || $proteinMin !== null) {
            $titleOrMealSearch = function ($searchQuery) use ($terms, $locale, $nameField): void {
                foreach ($terms as $term) {
                    $searchQuery->orWhereHas('translations', fn ($q) => $q->where('locale', $locale)->where('status', 'approved')->where('title', 'like', '%'.$term.'%'));
                }
                if ($terms !== []) {
                    $searchQuery->orWhereHas('mealTypes', function ($mealQuery) use ($terms, $nameField): void {
                        $mealQuery->where(function ($nameQuery) use ($terms, $nameField): void {
                            foreach ($terms as $term) {
                                $nameQuery->orWhere($nameField, 'like', '%'.$term.'%')
                                    ->orWhere('slug', 'like', '%'.$term.'%');
                            }
                        });
                    });
                    $searchQuery->orWhereHas('category', function ($categoryQuery) use ($terms, $nameField): void {
                        $categoryQuery->where(function ($nameQuery) use ($terms, $nameField): void {
                            foreach ($terms as $term) $nameQuery->orWhere($nameField,'like','%'.$term.'%');
                        });
                    })->orWhereHas('tags', function ($tagQuery) use ($terms, $nameField): void {
                        $tagQuery->where(function ($nameQuery) use ($terms, $nameField): void {
                            foreach ($terms as $term) $nameQuery->orWhere($nameField,'like','%'.$term.'%');
                        });
                    })->orWhereHas('dietaryPreferences', function ($dietQuery) use ($terms, $nameField): void {
                        $dietQuery->where(function ($nameQuery) use ($terms, $nameField): void {
                            foreach ($terms as $term) $nameQuery->orWhere($nameField,'like','%'.$term.'%');
                        });
                    });
                }
            };
            if ($ingredientIds !== []) {
            $query->withCount(['ingredients as matching_ingredients_count' => fn ($builder) => $builder->whereIn('ingredient_id', $ingredientIds)])
                ->where(function ($builder) use ($ingredientIds, $terms, $titleOrMealSearch): void {
                    $builder->whereHas('ingredients', fn ($ingredientsQuery) => $ingredientsQuery->whereIn('ingredient_id', $ingredientIds));
                    if ($terms !== []) $builder->orWhere($titleOrMealSearch);
                });
            } elseif ($terms !== []) {
                $query->where($titleOrMealSearch);
            }
            if ($allergyIds !== []) {
                $query->whereHas('ingredients');
                $query->whereDoesntHave('ingredients', fn ($ingredientsQuery) => $ingredientsQuery->whereIn('ingredient_id', $allergyIds));
            }
        } else {
            return response()->json([
                'recipes' => [],
                'locale' => $locale,
                'matched_ingredients' => [],
                'excluded_allergens' => [],
                'search_phrase' => '',
                ...$this->assistantReply($groq, $data['message'], [], [], $request->attributes->get('chat_history', []), $locale),
            ]);
        }

        if ($requestedMealTypes->isNotEmpty()) {
            $query->whereHas('mealTypes', fn ($mealQuery) => $mealQuery->whereIn('meal_types.id', $requestedMealTypes->pluck('id')));
        }

        if ($calorieMax !== null) $query->whereNotNull('calories_per_serving')->where('calories_per_serving', '<=', $calorieMax);
        if ($calorieMin !== null) $query->whereNotNull('calories_per_serving')->where('calories_per_serving', '>=', $calorieMin);
        if ($proteinMin !== null) $query->whereNotNull('protein_per_serving')->where('protein_per_serving', '>=', $proteinMin);
        if ($ingredientIds !== []) $query->orderByDesc('matching_ingredients_count');
        $recipes = $query->orderByDesc('id')->limit(12)->get();

        $response = [
            'recipes' => $recipes->map(fn (Recipe $recipe) => $recipe->translations->first() ? $presenter->publicPayload($recipe, $recipe->translations->first()) : null)->filter()->values(),
            'locale' => $locale,
            'matched_ingredients' => $matched->reject(fn (Ingredient $ingredient) => in_array($ingredient->id, $allergyIds, true))->map(fn (Ingredient $ingredient) => [
                'id' => $ingredient->id,
                'name' => $ingredient->{$nameField},
                'default_unit' => $ingredient->default_unit,
            ])->values(),
            'excluded_allergens' => $allergyIngredients->map(fn (Ingredient $ingredient) => $ingredient->{$nameField})->values(),
            'search_phrase' => $phrase,
        ];
        if ($allergyIds !== []) {
            $message = $recipes->isNotEmpty()
                ? ($locale === 'ar'
                    ? 'هذه وصفات لا تذكر المكوّن المستبعد في قوائمها. تحقّق من المكونات والملصقات واحتمال التلامس أثناء التحضير.'
                    : 'These recipes don’t list the excluded ingredient. Check every ingredient, product label, and possible cross-contact during preparation.')
                : ($locale === 'ar' ? 'لم أجد وصفات مطابقة يمكنني عرضها.' : 'I didn’t find any matching recipes to show.');
            return response()->json([...$response, 'assistant_message' => $message]);
        }

        return response()->json([...$response, ...$this->assistantReply(
            $groq,
            $data['message'],
            $recipes->map(fn (Recipe $recipe) => $recipe->translations->first() ? $presenter->publicPayload($recipe, $recipe->translations->first()) : [])->values()->all(),
            $response['excluded_allergens']->all(),
            $request->attributes->get('chat_history', []),
            $locale,
        )]);
    }

    private function assistantReply(GroqChatService $groq, string $message, array $recipes, array $allergens, array $history = [], string $locale = 'en'): array
    {
        $reply = $groq->reply($message, $recipes, $history, $allergens, $locale);
        if ($reply !== null) return ['assistant_message' => $reply, 'ai_available' => true, 'ai_provider' => 'groq'];

        $count = count($recipes);
        $arabic = $locale === 'ar';
        if ($count === 0) {
            $reply = $arabic ? 'لم أجد وصفة منشورة تطابق بحثك في قاعدة البيانات. جرّب اسم وصفة أو وجبة أو مكوّناً.' : 'I couldn’t find a published recipe matching that search. Try a recipe name, meal, or ingredient from the database.';
        } else {
            $reply = $arabic ? 'وجدت '.$count.' وصفة منشورة. اختر وصفتين لمقارنة التفاصيل.' : 'I found '.$count.' published recipe'.($count === 1 ? '' : 's').'. Choose up to two titles above to compare their details.';
        }
        if ($allergens !== []) {
            $reply .= $arabic ? ' استبعدت الوصفات التي تسرد '.implode('، ', $allergens).'؛ تحقّق من جميع المكونات والملصقات قبل تناول الطعام.' : ' Recipes listing '.implode(', ', $allergens).' were filtered out; please verify full ingredients and labels before eating.';
        }

        return ['assistant_message' => $reply, 'ai_available' => false, 'ai_provider' => 'groq'];
    }

    public function conversations(Request $request): JsonResponse
    {
        return response()->json(['conversations' => $request->user()->recipeAssistantConversations()->withCount('messages')->latest('updated_at')->limit(30)->get(['id','title','updated_at'])]);
    }

    public function createConversation(Request $request): JsonResponse
    {
        $conversation = $request->user()->recipeAssistantConversations()->create(['title' => 'New chat']);
        return response()->json(['conversation' => $conversation, 'messages' => []], 201);
    }

    public function showConversation(Request $request, RecipeAssistantConversation $conversation): JsonResponse
    {
        abort_unless($conversation->user_id === $request->user()->id, 404);
        return response()->json(['conversation' => $conversation, 'messages' => $conversation->messages()->orderBy('id')->get()]);
    }

    public function deleteConversation(Request $request, RecipeAssistantConversation $conversation): JsonResponse
    {
        abort_unless($conversation->user_id === $request->user()->id, 404);
        $conversation->delete();
        return response()->json(['message' => 'Conversation deleted.']);
    }

    public function sendMessage(Request $request, RecipeAssistantConversation $conversation, GroqChatService $groq, RecipeTranslationService $presenter): JsonResponse
    {
        $locale = RecipeLocale::fromRequest($request);
        abort_unless($conversation->user_id === $request->user()->id, 404);
        $data = $request->validate(['message' => ['required', 'string', 'max:1000']]);
        $history = $conversation->messages()->orderByDesc('id')->limit(8)->get()->reverse()->map(fn ($row) => ['role' => $row->role, 'content' => $row->content])->values()->all();
        $conversation->messages()->create(['role' => 'user', 'content' => $data['message']]);
        if (preg_match('/\b(compare|comparison|versus|\bvs\.?\b)\b|قارن|مقارنة/iu', $data['message'])) {
            $contextIds = $conversation->recipe_context ?? [];
            $ordinals = ['first'=>1,'1st'=>1,'second'=>2,'2nd'=>2,'third'=>3,'3rd'=>3,'fourth'=>4,'4th'=>4,'last'=>count($contextIds)];
            preg_match_all('/\b(first|1st|second|2nd|third|3rd|fourth|4th|last)\b/i', $data['message'], $found);
            $ids = [];
            foreach ($found[1] as $word) { $n = $ordinals[strtolower($word)] ?? 0; if ($n > 0 && isset($contextIds[$n-1])) $ids[] = (int) $contextIds[$n-1]; }
            if ($ids === [] && count($contextIds) === 2 && preg_match('/\b(them|both)\b/i', $data['message'])) $ids = array_map('intval', $contextIds);
            if (count($ids) < 2) {
                preg_match_all('/\b(?:recipe\s+)?#?(\d+)\b/', $data['message'], $numbers);
                foreach ($numbers[1] as $id) if (Recipe::where('status','published')->whereKey((int)$id)->exists()) $ids[] = (int)$id;
            }
            if (count($ids) < 2) {
                $normalizedMessage = $this->normalize($data['message']);
                Recipe::query()->where('status','published')->whereHas('translations',fn($q)=>$q->where('locale',$locale)->where('status','approved'))->with(['translations'=>fn($q)=>$q->where('locale',$locale)->where('status','approved')])->get(['id'])->each(function (Recipe $recipe) use (&$ids, $normalizedMessage): void {
                    foreach ($recipe->translations as $translation) {
                        $title = $translation->title;
                        $normalizedTitle = $this->normalize((string)$title);
                        if ($normalizedTitle !== '' && str_contains($normalizedMessage, $normalizedTitle)) { $ids[] = (int)$recipe->id; break; }
                    }
                });
            }
            $ids = array_values(array_unique($ids));
            if (count($ids) === 2) {
                $pair = Recipe::query()->where('status','published')->whereIn('id',$ids)->whereHas('translations',fn($q)=>$q->where('locale',$locale)->where('status','approved'))->with(['translations'=>fn($q)=>$q->where('locale',$locale)->where('status','approved')->with('ingredientUnits'),'category','ingredients.ingredient','mealTypes','dietaryPreferences','tags'])->get()->sortBy(fn($recipe)=>array_search($recipe->id,$ids))->values();
                if ($pair->count() === 2) {
                    $left = $pair[0]; $right = $pair[1];
                    $fields = ['calories_per_serving'=>'kcal per serving','protein_per_serving'=>'g protein per serving','carbs_per_serving'=>'g carbohydrates per serving','fat_per_serving'=>'g fat per serving','fiber_per_serving'=>'g fiber per serving','preparation_time'=>'min preparation','cooking_time'=>'min cooking','servings'=>'servings'];
                    $comparison = [];
                    foreach ($fields as $field=>$unit) {
                        $a=$left->{$field}; $b=$right->{$field};
                        $comparison[]=['field'=>$field,'label'=>str_replace('_',' ',ucfirst($field)),'first'=>$a,'second'=>$b,'difference'=>is_numeric($a)&&is_numeric($b)?round(abs((float)$a-(float)$b),2):null,'unit'=>$unit];
                    }
                    $comparison[]=['field'=>'difficulty','label'=>'Difficulty','first'=>$left->difficulty,'second'=>$right->difficulty,'difference'=>'—','unit'=>null];
                    $localized = $pair->map(fn($recipe)=>$presenter->publicPayload($recipe,$recipe->translations->first()))->values();
                    $comparison[]=['field'=>'category','label'=>'Category','first'=>$localized[0]['category']['name']??null,'second'=>$localized[1]['category']['name']??null,'difference'=>'—','unit'=>null];
                    $comparison[]=['field'=>'ingredients','label'=>'Ingredients','first'=>collect($localized[0]['ingredients'])->pluck('name')->filter()->implode(', '),'second'=>collect($localized[1]['ingredients'])->pluck('name')->filter()->implode(', '),'difference'=>'—','unit'=>null];
                    $recipeData = $localized->all();
                    $recipeData[] = ['verified_comparison_values' => $comparison];
                    $reply = $groq->reply($data['message'], $recipeData, $history, [], $locale);
                    $assistant = $reply ?? ($locale === 'ar' ? 'إليك المقارنة وفق القيم المتاحة في قاعدة البيانات. القيم غير الموجودة موضحة بأنها غير متاحة.' : 'Here is the comparison using the values available in the recipe database. Missing values are shown as unavailable.');
                    $conversation->messages()->create(['role'=>'assistant','content'=>$assistant,'recipe_ids'=>$ids,'metadata'=>['comparison'=>$comparison]]);
                    $conversation->forceFill(['recipe_context'=>$ids])->save();
                    return response()->json(['assistant_message'=>$assistant,'recipes'=>$localized,'comparison'=>$comparison,'locale'=>$locale,'ai_available'=>$reply!==null,'ai_provider'=>'groq','matched_ingredients'=>[],'excluded_allergens'=>[]]);
                }
            }
            if (count($ids) !== 2) {
                $reply = $locale === 'ar'
                    ? (count($contextIds)>2 ? 'أي وصفتين تريد مقارنتهما؟ يمكنك قول «قارن الأولى والثالثة».' : 'اذكر وصفتين منشورتين أو ابحث عن وصفات أولاً، ثم حدد الوصفتين للمقارنة.')
                    : (count($contextIds)>2 ? 'Which two recipes should I compare? You can say “compare the first and third”.' : 'Please name two published recipes or search for recipes first, then tell me which two to compare.');
                $conversation->messages()->create(['role'=>'assistant','content'=>$reply,'recipe_ids'=>[],'metadata'=>['needs_clarification'=>true]]);
                return response()->json(['assistant_message'=>$reply,'recipes'=>[],'matched_ingredients'=>[],'excluded_allergens'=>[],'ai_available'=>false]);
            }
        }
        $contextIds = $conversation->recipe_context ?? [];
        $referenceIds = [];
        $ordinalsForFollowup = ['first'=>1,'1st'=>1,'second'=>2,'2nd'=>2,'third'=>3,'3rd'=>3,'fourth'=>4,'4th'=>4,'last'=>count($contextIds)];
        preg_match_all('/\b(first|1st|second|2nd|third|3rd|fourth|4th|last)\b/i', $data['message'], $referenceWords);
        foreach ($referenceWords[1] as $word) { $index=$ordinalsForFollowup[strtolower($word)]??0; if($index>0&&isset($contextIds[$index-1]))$referenceIds[]=(int)$contextIds[$index-1]; }
        if ($referenceIds === [] && count($contextIds) === 1 && preg_match('/\b(that|it|its|this)\b/i', $data['message'])) $referenceIds = [(int)$contextIds[0]];
        if (count($referenceIds) === 1) {
            $followupRecipes = Recipe::query()->where('status','published')->whereKey($referenceIds[0])->whereHas('translations',fn($q)=>$q->where('locale',$locale)->where('status','approved'))->with(['translations'=>fn($q)=>$q->where('locale',$locale)->where('status','approved')->with('ingredientUnits'),'category','ingredients.ingredient','mealTypes','dietaryPreferences','tags'])->get();
            $localizedFollowups = $followupRecipes->map(fn($recipe)=>$presenter->publicPayload($recipe,$recipe->translations->first()))->values();
            $context = $localizedFollowups->all();
            $reply = $groq->reply($data['message'], $context, $history, [], $locale);
            $assistant = $reply ?? ($locale === 'ar' ? 'وجدت الوصفة المشار إليها في قاعدة البيانات، لكن خدمة Groq غير متاحة حالياً. يرجى المحاولة لاحقاً.' : 'I found the referenced recipe in the database, but Groq is unavailable right now. Please try again shortly.');
            $conversation->messages()->create(['role'=>'assistant','content'=>$assistant,'recipe_ids'=>$referenceIds,'metadata'=>['ai_available'=>$reply!==null]]);
            return response()->json(['assistant_message'=>$assistant,'recipes'=>$localizedFollowups,'locale'=>$locale,'matched_ingredients'=>[],'excluded_allergens'=>[],'ai_available'=>$reply!==null,'ai_provider'=>'groq']);
        }
        $request->attributes->set('chat_history', $history);
        $request->merge(['locale' => $locale]);
        $result = $this->search($request, $groq, $presenter)->getData(true);
        $ids = collect($result['recipes'] ?? [])->pluck('id')->map(fn ($id) => (int) $id)->values()->all();
        $conversation->messages()->create(['role' => 'assistant', 'content' => $result['assistant_message'] ?? 'I could not complete that request.', 'recipe_ids' => $ids, 'metadata' => ['ai_available' => $result['ai_available'] ?? false, 'excluded_allergens' => $result['excluded_allergens'] ?? []]]);
        $context = $conversation->recipe_context ?? [];
        if ($ids) $context = $ids;
        $conversation->forceFill(['recipe_context' => $context, 'title' => $conversation->title === 'New chat' ? mb_substr($data['message'], 0, 100) : $conversation->title])->save();
        $result['conversation_id'] = $conversation->id;
        return response()->json($result);
    }

    private function recipeContext(Recipe $recipe): array
    {
        return [
            'id' => $recipe->id, 'title' => $recipe->title, 'title_ar' => $recipe->title_ar,
            'description' => $recipe->description, 'instructions' => $recipe->instructions,
            'category' => $recipe->category?->name, 'preparation_time' => $recipe->preparation_time,
            'cooking_time' => $recipe->cooking_time, 'servings' => $recipe->servings,
            'calories_per_serving' => $recipe->calories_per_serving, 'protein_per_serving' => $recipe->protein_per_serving,
            'carbs_per_serving' => $recipe->carbs_per_serving, 'fat_per_serving' => $recipe->fat_per_serving,
            'fiber_per_serving' => $recipe->fiber_per_serving, 'difficulty' => $recipe->difficulty,
            'ingredients' => $recipe->ingredients->map(fn ($row) => ['name' => $row->ingredient?->name, 'amount' => $row->quantity, 'unit' => $row->unit])->values()->all(),
            'meal_types' => $recipe->mealTypes->pluck('name')->all(), 'dietary_preferences' => $recipe->dietaryPreferences->pluck('name')->all(),
            'tags' => $recipe->tags->pluck('name')->all(),
        ];
    }

    private function normalize(string $value): string
    {
        $value = mb_strtolower($value);
        $value = preg_replace('/[^\p{L}\p{N}\s]/u', ' ', $value) ?? $value;
        return trim(preg_replace('/\s+/u', ' ', $value) ?? $value);
    }
}
