<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Feature extends Model
{
    protected $fillable = ['name', 'slug', 'description'];
    public function plans(): BelongsToMany { return $this->belongsToMany(SubscriptionPlan::class, 'plan_features')->withPivot('usage_limit')->withTimestamps(); }
}
