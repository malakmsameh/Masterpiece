<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SubscriptionPlan extends Model
{
    protected $fillable = ['name', 'description', 'price', 'currency', 'billing_cycle', 'is_active'];
    protected function casts(): array { return ['price' => 'decimal:2', 'is_active' => 'boolean']; }
    public function features(): BelongsToMany { return $this->belongsToMany(Feature::class, 'plan_features')->withPivot('usage_limit')->withTimestamps(); }
    public function subscriptions(): HasMany { return $this->hasMany(Subscription::class); }
}
