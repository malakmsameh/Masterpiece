<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlannedMeal extends Model
{
    protected $fillable = ['meal_plan_id', 'recipe_id', 'meal_type_id', 'scheduled_date', 'servings', 'custom_meal_name', 'custom_calories', 'custom_protein', 'custom_carbs', 'custom_fat', 'notes'];
    protected function casts(): array { return ['scheduled_date' => 'date', 'servings' => 'float', 'custom_calories' => 'float', 'custom_protein' => 'float', 'custom_carbs' => 'float', 'custom_fat' => 'float']; }
    public function plan(): BelongsTo { return $this->belongsTo(MealPlan::class, 'meal_plan_id'); }
    public function recipe(): BelongsTo { return $this->belongsTo(Recipe::class); }
    public function mealType(): BelongsTo { return $this->belongsTo(MealType::class); }
}
