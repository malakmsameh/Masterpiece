<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FastingSession extends Model
{
    protected $fillable = ['user_id', 'fasting_schedule_id', 'started_at', 'ended_at', 'status'];
    protected function casts(): array { return ['started_at' => 'datetime', 'ended_at' => 'datetime']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function schedule(): BelongsTo { return $this->belongsTo(FastingSchedule::class, 'fasting_schedule_id'); }
}
