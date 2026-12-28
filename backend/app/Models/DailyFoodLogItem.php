<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DailyFoodLogItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['ingredient_id', 'grams', 'ingredient_snapshot'];

    protected function casts(): array
    {
        return ['grams' => 'float', 'ingredient_snapshot' => 'array'];
    }

    public function foodLog(): BelongsTo
    {
        return $this->belongsTo(DailyFoodLog::class, 'daily_food_log_id');
    }

    public function ingredient(): BelongsTo
    {
        return $this->belongsTo(Ingredient::class);
    }
}
