<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecipeIngredientTranslation extends Model
{
    protected $fillable = ['recipe_translation_id', 'recipe_ingredient_id', 'unit_label'];

    public function recipeTranslation(): BelongsTo
    {
        return $this->belongsTo(RecipeTranslation::class);
    }

    public function recipeIngredient(): BelongsTo
    {
        return $this->belongsTo(RecipeIngredient::class);
    }
}
