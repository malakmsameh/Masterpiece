<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MealType extends Model
{
    protected $fillable = ['name', 'name_ar', 'slug', 'sort_order', 'is_active'];

    protected function casts(): array
    {
        return ['sort_order' => 'integer', 'is_active' => 'boolean'];
    }

    public function recipes(): BelongsToMany
    {
        return $this->belongsToMany(Recipe::class, 'recipe_meal_type')->withTimestamps();
    }

    public function plannedMeals(): HasMany { return $this->hasMany(PlannedMeal::class); }
    public function foodLogs(): HasMany { return $this->hasMany(DailyFoodLog::class); }
}
