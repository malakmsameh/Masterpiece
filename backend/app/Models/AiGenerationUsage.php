<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiGenerationUsage extends Model
{
    protected $fillable = [
        'user_id', 'guest_key_hash', 'ip_key_hash', 'mode', 'status', 'provider', 'model',
        'prompt_tokens', 'completion_tokens', 'total_tokens', 'estimated_cost', 'failure_code',
    ];

    protected function casts(): array
    {
        return ['estimated_cost' => 'decimal:8'];
    }
}
