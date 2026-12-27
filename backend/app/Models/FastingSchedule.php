<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FastingSchedule extends Model
{
    protected $fillable = ['user_id', 'name', 'fasting_hours', 'eating_hours', 'eating_start_time', 'is_active'];
    protected function casts(): array { return ['fasting_hours' => 'integer', 'eating_hours' => 'integer', 'is_active' => 'boolean']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function sessions(): HasMany { return $this->hasMany(FastingSession::class); }
}
