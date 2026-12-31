<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Recipe;
use App\Models\User;
use App\Services\AdultEnergyEstimate;
use App\Services\AiCompletionService;
use App\Services\RecipeNutrition;
use App\Services\WeeklyPlannerAccess;
use App\Support\RecipeLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

final class WeeklyMealPlannerController extends Controller
{
    public function status(Request $request, WeeklyPlannerAccess $access): JsonResponse
    {
        return response()->json($this->state($request->user(),$access));
    }

    public function preferences(Request $request, WeeklyPlannerAccess $access): JsonResponse
    {
        $data = $request->validate([
            'goal' => ['required',Rule::in(AdultEnergyEstimate::GOALS)],
            'adult_confirmed' => ['required','boolean'],
            'daily_target' => ['nullable','integer','between:800,6000'],
            'use_estimated_target' => ['sometimes','boolean'],
            'max_minutes' => ['nullable','integer','between:10,180'],
            'diet_ids' => ['sometimes','array','max:10'],
            'diet_ids.*' => ['integer','distinct',Rule::exists('dietary_preferences','id')->where('is_active',true)],
            'allergy_ids' => ['sometimes','array','max:10'],
            'allergy_ids.*' => ['integer','distinct',Rule::exists('allergies','id')->where('is_active',true)],
            'about' => ['sometimes','array:date_of_birth,height_cm,current_weight,gender,activity_level,arabic_style'],
            'about.arabic_style' => ['sometimes',Rule::in(['formal','levantine'])],
            'about.date_of_birth' => ['nullable','date_format:Y-m-d','before_or_equal:today','after:1900-01-01'],
            'about.height_cm' => ['nullable','numeric','between:120,230'],
            'about.current_weight' => ['nullable','numeric','between:35,250'],
            'about.gender' => ['nullable',Rule::in(['female','male','prefer not to say'])],
            'about.activity_level' => ['nullable',Rule::in(array_keys(AdultEnergyEstimate::ACTIVITY))],
        ]);
        $user = $request->user();
        DB::transaction(function() use($user,$data) {
            $user = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $about = $data['about'] ?? [];
            $this->validateAdultUse($user,$data['goal'],(bool) $data['adult_confirmed'],$data['daily_target'] ?? null);
            if (array_key_exists('date_of_birth',$about)) $user->date_of_birth = $about['date_of_birth'];
            if (array_key_exists('gender',$about)) $user->gender = $about['gender'] ?? 'prefer not to say';
            if (array_key_exists('arabic_style',$about)) $user->arabic_style = $about['arabic_style'];
            $this->validateAdultUse($user,$data['goal'],(bool) $data['adult_confirmed'],$data['daily_target'] ?? null);
            if ($about !== []) {
                $user->save();
                $measurements = array_intersect_key($about,array_flip(['height_cm','current_weight','activity_level']));
                if ($user->profile()->exists() || array_filter($measurements,fn ($v)=>$v !== null) !== [] || $data['goal'] !== 'balanced' || ($data['daily_target'] ?? null) !== null) {
                    $user->profile()->updateOrCreate(['user_id'=>$user->id],[
                        ...$measurements,'fitness_goal'=>$data['goal'],'daily_calorie_target'=>$data['daily_target'] ?? null,
                    ]);
                }
            }
            if ($data['use_estimated_target'] ?? false) {
                $estimate = $this->estimate($user, (bool)$data['adult_confirmed']);
                $target = $estimate['tdee'] ?? null;
                // Use only a maintenance estimate, never an automatic restriction or surplus.
                $data['daily_target'] = $target !== null && $target >= 1200 && $target <= 6000 ? $target : null;
                if ($user->profile()->exists()) $user->profile()->update(['daily_calorie_target'=>$data['daily_target']]);
            }
            DB::table('weekly_planner_preferences')->upsert([[
                'user_id'=>$user->id,'goal'=>$data['goal'],'adult_confirmed'=>$data['adult_confirmed'],
                'daily_target'=>$data['daily_target'] ?? null,'max_minutes'=>$data['max_minutes'] ?? null,
                'created_at'=>now(),'updated_at'=>now(),
            ]],['user_id'],['goal','adult_confirmed','daily_target','max_minutes','updated_at']);
            if (array_key_exists('diet_ids',$data)) $user->dietaryPreferences()->sync($data['diet_ids']);
            if (array_key_exists('allergy_ids',$data)) {
                $prior = $user->allergies()->get()->keyBy('id');
                $sync = [];
                foreach ($data['allergy_ids'] as $id) {
                    $sync[$id] = $prior->has($id) ? [] : ['severity'=>'moderate'];
                }
                $user->allergies()->sync($sync);
            }
        });
        return response()->json($this->state($user->fresh(),$access));
    }

    public function trial(Request $request, WeeklyPlannerAccess $access): JsonResponse
    {
        $request->validate(['confirm_no_charge'=>['required','accepted']]);
        return response()->json(['access'=>$access->activateTrial($request->user())]);
    }

    public function preview(Request $request, WeeklyPlannerAccess $access, AiCompletionService $ai, RecipeNutrition $nutrition): JsonResponse
    {
        $data = $request->validate([
            'start_date'=>['required','date_format:Y-m-d'],
            'meals_per_day'=>['required','integer','between:1,3'],
            'cuisine'=>['nullable',Rule::in(['levantine','all'])],
            'goal'=>['nullable',Rule::in(AdultEnergyEstimate::GOALS)],
        ]);
        $locale = RecipeLocale::fromRequest($request);
        $user = $request->user();
        $saved = $this->settings($user);
        $goal = $data['goal'] ?? $saved['goal'];
        $target = $saved['daily_target'];
        $this->validateAdultUse($user,$goal,$saved['adult_confirmed'],$target);
        $start = Carbon::createFromFormat('!Y-m-d',$data['start_date']);
        abort_if($start->lt(now()->startOfDay()) || $start->gt(now()->addDays(90)->startOfDay()), 422, 'Start within the next 90 days.');
        abort_if($user->allergies()->exists(), 422, 'Automatic planning is unavailable with recorded allergies because the recipe catalogue cannot verify allergen safety. You can still build a plan manually.');
        $count = (int) $data['meals_per_day'];
        $info = $access->status($user);
        abort_if($count > $info['meals_per_day_max'],403,'This number of daily suggestions requires Plus.');
        abort_if($info['remaining'] < 1,429,'Your weekly preview allowance has been used.');
        $diets = $user->dietaryPreferences()->pluck('dietary_preferences.id');
        $disliked = $user->dislikedIngredients()->pluck('ingredients.id');
        $query = Recipe::query()->where('status','published')->where('servings','>',0)
            ->whereHas('translations',fn ($q)=>$q->where('locale',$locale)->where('status','approved'))
            ->with(['ingredients.ingredient','translations'=>fn ($q)=>$q->where('locale',$locale)->where('status','approved')])
            ->whereDoesntHave('ingredients',fn ($q)=>$q->whereIn('ingredient_id',$disliked));
        if (($data['cuisine'] ?? 'all') === 'levantine') {
            $query->whereHas('category', fn ($q) => $q->whereIn('name', [
                'Jordanian', 'Levantine', 'Palestinian', 'Lebanese', 'Syrian',
            ]));
        }
        foreach ($diets as $diet) $query->whereHas('dietaryPreferences',fn ($q)=>$q->whereKey($diet));
        if ($saved['max_minutes']) {
            $query->where(function ($q) use ($saved) {
                $q->where(fn ($timed) => $timed->whereNotNull('preparation_time')->orWhereNotNull('cooking_time'))
                    ->whereRaw('COALESCE(preparation_time,0) + COALESCE(cooking_time,0) <= ?',[$saved['max_minutes']]);
            });
        }
        $budget = $target === null ? null : $target / 3;
        $candidates = $query->latest('id')->limit(120)->get()->map(function (Recipe $r) use ($nutrition,$budget,$goal,$locale) {
            $base = $nutrition->calculate($r)['per_serving'];
            $calories = $base['calories']; $protein = $base['protein'];
            if ($calories === null || $calories <= 0 || $protein === null) return null;
            $portion = $budget === null ? 1.0 : max(.5,min(2,round($budget/$calories*4)/4));
            $score = match ($goal) {
                'lose' => $calories,
                'gain' => -$calories,
                'bulk' => -$protein,
                default => $budget === null ? 0 : abs($calories-$budget),
            };
            $ingredients = $r->ingredients->map(function ($row) use ($locale) {
                $ingredient = $row->ingredient;
                $name = trim((string) ($locale === 'ar' ? $ingredient?->name_ar : $ingredient?->name));
                if ($name === '' || ($locale === 'ar' && !preg_match('/\p{Arabic}/u', $name))) return null;
                return ['id'=>$ingredient->id,'name'=>$name];
            })->filter()->unique('id')->values()->all();
            return ['ingredients'=>$ingredients,'recipe_id'=>$r->id,'title'=>$r->translations->first()->title,'image'=>$r->image,
                'minutes'=>($r->preparation_time ?? 0)+($r->cooking_time ?? 0),
                'servings'=>$portion,'calories'=>round($calories*$portion),'protein'=>round($protein*$portion,1),'score'=>$score];
        })->filter()->sortBy('score')->take(in_array($goal,['lose','gain','bulk'],true) ? 12 : 24)->values()->all();
        abort_if(count($candidates)<max(3,$count),422,'Not enough published recipes match these preferences. Try a longer cooking time or build a plan manually.');

        // Model sees only the goal and recipe facts, never account details or medical information.
        $week = $access->reserve($user,$count);
        $source = 'catalog';
        try {
            $response = $ai->json('weekly_meal_planner',[
                'goal'=>$goal,'recipes'=>array_map(fn($r)=>array_intersect_key($r,array_flip(['recipe_id','title','minutes','calories','protein'])),$candidates),
            ],$locale);
            // Provider can rank whitelisted IDs only. Serving sizes and nutrition are always server-derived.
            $pool = array_column($candidates,null,'recipe_id');
            $suggested = $response['recipe_ids'] ?? [];
            $ranked = [];
            foreach (array_slice(is_array($suggested) ? $suggested : [],0,24) as $id) {
                if (is_int($id) && isset($pool[$id])) $ranked[$id] = $pool[$id];
            }
            if (count($ranked)>=min(5,count($pool))) {
                $candidates = array_values($ranked+$pool);
                $source = 'ai';
            }
        } catch (\Throwable $error) {
            report($error);
        } finally {
            if ($source === 'catalog') $access->release($user,$week);
        }

        $days = [];
        $pool = count($candidates);
        $dayCount = $info['tier'] === 'plus' ? 7 : 1;
        for ($day=0;$day<$dayCount;$day++) {
            $date = $start->copy()->addDays($day)->toDateString();
            $meals = [];
            for ($slot=0;$slot<$count;$slot++) {
                $candidate = $candidates[($day*$count+$slot)%$pool];
                unset($candidate['score']);
                $meals[] = [...$candidate,'scheduled_date'=>$date];
            }
            $days[] = ['date'=>$date,'meals'=>$meals];
        }
        return response()->json(['source'=>$source,'goal'=>$goal,'start_date'=>$start->toDateString(),
            'end_date'=>$start->copy()->addDays($dayCount-1)->toDateString(),'days'=>$days,
            'alternatives'=>array_map(function (array $recipe) {
                unset($recipe['score']);
                return $recipe;
            }, $candidates),'access'=>$access->status($user)]);
    }

    // A bounded, catalog-only sample: no provider call, quota use or paid-plan data.
    public function sample(Request $request, RecipeNutrition $nutrition): JsonResponse
    {
        $user = $request->user();
        $locale = RecipeLocale::fromRequest($request);
        $settings = $this->settings($user);
        $this->validateAdultUse($user,$settings['goal'],$settings['adult_confirmed'],$settings['daily_target']);
        if ($user->allergies()->exists()) return response()->json(['meals'=>[],'reason'=>'allergies']);
        $query = Recipe::query()->where('status','published')->where('servings','>',0)
            ->whereHas('translations',fn ($q)=>$q->where('locale',$locale)->where('status','approved'))
            ->with(['ingredients.ingredient','translations'=>fn ($q)=>$q->where('locale',$locale)->where('status','approved')])
            ->whereDoesntHave('ingredients',fn ($q)=>$q->whereIn('ingredient_id',$user->dislikedIngredients()->pluck('ingredients.id')));
        foreach ($settings['diet_ids'] as $diet) $query->whereHas('dietaryPreferences',fn ($q)=>$q->whereKey($diet));
        if ($settings['max_minutes']) $query->whereRaw('COALESCE(preparation_time,0) + COALESCE(cooking_time,0) <= ?',[$settings['max_minutes']])
            ->where(fn ($q)=>$q->whereNotNull('preparation_time')->orWhereNotNull('cooking_time'));
        $meals = $query->latest('id')->limit(40)->get()->map(function (Recipe $r) use ($nutrition) {
            $base = $nutrition->calculate($r)['per_serving'];
            if ($base['calories'] === null || $base['calories'] <= 0 || $base['protein'] === null) return null;
            return ['recipe_id'=>$r->id,'title'=>$r->translations->first()->title,'calories'=>$base['calories'],'protein'=>$base['protein']];
        })->filter()->take(3)->values();
        return response()->json(['meals'=>$meals,'reason'=>$meals->isEmpty()?'insufficient':null]);
    }

    private function state(User $user, WeeklyPlannerAccess $access): array
    {
        $profile = $user->profile()->first();
        $settings = $this->settings($user);
        $estimate = $this->estimate($user, $settings['adult_confirmed']);
        return ['preferences'=>$settings,'access'=>$access->status($user),'estimate'=>$estimate,'about'=>[
            'date_of_birth'=>$user->date_of_birth ? Carbon::parse($user->date_of_birth)->toDateString() : null,
            'gender'=>$user->gender,'arabic_style'=>$user->arabic_style,'height_cm'=>$profile?->height_cm,'current_weight'=>$profile?->current_weight,
            'activity_level'=>$profile?->activity_level,
        ]];
    }

    private function estimate(User $user, bool $adult): ?array
    {
        $profile = $user->profile()->first();
        $age = $user->date_of_birth ? Carbon::parse($user->date_of_birth)->age : null;
        if (!$adult || $age < 20 || $profile?->height_cm < 120 || $profile?->height_cm > 230
            || $profile?->current_weight < 35 || $profile?->current_weight > 250) return null;
        $calculator = new AdultEnergyEstimate();
        if ($age <= 78 && in_array($user->gender,['female','male'],true)
            && isset(AdultEnergyEstimate::ACTIVITY[$profile->activity_level])) {
            return $calculator->calculate($age,$profile->height_cm,$profile->current_weight,$user->gender,$profile->activity_level);
        }
        return $calculator->bmi($profile->height_cm,$profile->current_weight);
    }

    private function settings(User $user): array
    {
        $saved = DB::table('weekly_planner_preferences')->where('user_id',$user->id)->first();
        return [
            'is_configured'=>(bool)$saved,'goal'=>$saved?->goal ?? 'balanced',
            'adult_confirmed'=>(bool)$saved?->adult_confirmed,
            'daily_target'=>$saved?->daily_target,'max_minutes'=>$saved?->max_minutes,
            'diet_ids'=>$user->dietaryPreferences()->pluck('dietary_preferences.id'),
            'allergy_ids'=>$user->allergies()->pluck('allergies.id'),
        ];
    }

    private function validateAdultUse(User $user,string $goal,bool $adult,?int $target): void
    {
        $under20 = $user->date_of_birth && Carbon::parse($user->date_of_birth)->age < 20;
        abort_if(($goal !== 'balanced' || $target !== null) && (!$adult || $under20),
            422,'Weight goals and calorie targets require age 20 or older. Choose balanced suggestions instead.');
    }
}
