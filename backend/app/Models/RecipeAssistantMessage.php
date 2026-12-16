<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecipeAssistantMessage extends Model
{
    protected $fillable = ['conversation_id', 'role', 'content', 'recipe_ids', 'metadata'];
    protected function casts(): array { return ['recipe_ids' => 'array', 'metadata' => 'array']; }
    public function conversation(): BelongsTo { return $this->belongsTo(RecipeAssistantConversation::class, 'conversation_id'); }
}
