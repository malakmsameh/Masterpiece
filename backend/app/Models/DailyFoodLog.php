<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DailyFoodLog extends Model
{
    protected $fillable = ['user_id', 'recipe_id', 'meal_type_id', 'consumed_at', 'servings', 'calories', 'protein', 'carbohydrates', 'fat', 'notes'];
    protected function casts(): array { return ['consumed_at' => 'datetime', 'servings' => 'float', 'calories' => 'float', 'protein' => 'float', 'carbohydrates' => 'float', 'fat' => 'float']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function recipe(): BelongsTo { return $this->belongsTo(Recipe::class); }
    public function mealType(): BelongsTo { return $this->belongsTo(MealType::class); }
    public function items(): HasMany { return $this->hasMany(DailyFoodLogItem::class); }
}
