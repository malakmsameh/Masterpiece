<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RecipeTranslation extends Model
{
    public const LOCALES = ['ar', 'en'];

    public const STATUSES = ['draft', 'pending_review', 'approved', 'rejected', 'needs_review'];

    protected $fillable = [
        'recipe_id', 'locale', 'title', 'description', 'instructions', 'nutrition_note',
        'status', 'content_source', 'source_locale', 'source_translation_id',
        'content_hash', 'source_content_hash', 'source_content_snapshot',
        'created_by_admin_id', 'reviewed_by_admin_id', 'submitted_at', 'reviewed_at',
        'approved_at', 'review_notes',
    ];

    protected function casts(): array
    {
        return [
            'source_content_snapshot' => 'array',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'approved_at' => 'datetime',
        ];
    }

    public static function hashContent(array $content): string
    {
        return hash('sha256', json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR));
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }

    public function sourceTranslation(): BelongsTo
    {
        return $this->belongsTo(self::class, 'source_translation_id');
    }

    public function createdByAdmin(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'created_by_admin_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'reviewed_by_admin_id');
    }

    public function ingredientUnits(): HasMany
    {
        return $this->hasMany(RecipeIngredientTranslation::class);
    }
}
