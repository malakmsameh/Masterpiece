<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AiPrompt extends Model
{
    protected $fillable = ['feature', 'prompt', 'version', 'created_by_admin_id', 'updated_by_admin_id'];

    protected function casts(): array { return ['prompt' => 'encrypted']; }

    public function creator(): BelongsTo { return $this->belongsTo(Admin::class, 'created_by_admin_id'); }
    public function updater(): BelongsTo { return $this->belongsTo(Admin::class, 'updated_by_admin_id'); }
    public function versions(): HasMany { return $this->hasMany(AiPromptVersion::class, 'feature', 'feature'); }
}
