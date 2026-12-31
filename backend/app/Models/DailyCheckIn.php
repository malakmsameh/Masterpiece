<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DailyCheckIn extends Model
{
    protected $fillable = ['date', 'mood', 'activity_minutes', 'sleep_hours', 'notes'];
    protected $hidden = ['notes'];

    protected function casts(): array
    {
        return ['activity_minutes' => 'integer', 'sleep_hours' => 'float', 'notes' => 'encrypted'];
    }
}
