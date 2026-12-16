<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RecipeIngredient extends Model
{
	    /** @use HasFactory<\Database\Factories\RecipeFactory> */
    use HasFactory;

	protected $table = 'recipe_ingredients';

	public $incrementing = true;
		protected $fillable = [
		'recipe_id',
		'ingredient_id',
		'quantity',
		'quantity_grams',
		'unit',
		'notes',
		'notes_ar',
		];

	protected static function booted(): void
	{
		static::saving(function (self $row): void {
			if ($row->quantity_grams !== null) {
				return;
			}

			$unit = strtolower(trim((string) $row->unit));
			if (in_array($unit, ['g', 'gram', 'grams'], true)) {
				$row->quantity_grams = $row->quantity;
			} elseif (in_array($unit, ['kg', 'kilogram', 'kilograms'], true)) {
				$row->quantity_grams = (float) $row->quantity * 1000;
			}
		});
	}


	protected function casts(): array
	{
		return [
			'quantity' => 'float',
			'quantity_grams' => 'float',
		];
	}
	public function recipe()
	{
		return $this->belongsTo(Recipe::class);
	}
	public function ingredient()
	{
		return $this->belongsTo(Ingredient::class);
	}

	public function translations()
	{
		return $this->hasMany(RecipeIngredientTranslation::class);
	}
}
