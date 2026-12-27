<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MealPlan extends Model
{
    protected $fillable = ['user_id', 'title', 'plan_type', 'creation_method', 'start_date', 'end_date', 'daily_calorie_target', 'status'];
    protected function casts(): array { return ['start_date' => 'date', 'end_date' => 'date', 'daily_calorie_target' => 'integer']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function meals(): HasMany { return $this->hasMany(PlannedMeal::class); }
}
