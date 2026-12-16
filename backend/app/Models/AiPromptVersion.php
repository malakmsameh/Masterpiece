<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiPromptVersion extends Model
{
    protected $fillable = ['feature', 'version', 'prompt', 'action', 'restored_from_version', 'changed_by_admin_id'];

    protected function casts(): array { return ['prompt' => 'encrypted']; }

    public function changedByAdmin(): BelongsTo { return $this->belongsTo(Admin::class, 'changed_by_admin_id'); }
}
