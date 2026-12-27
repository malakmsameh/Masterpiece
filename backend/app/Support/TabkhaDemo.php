<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

final class TabkhaDemo
{
    public static function enabled(): bool
    {
        return (bool) preg_match('/^tabkha_demo_[a-z0-9]{1,32}$/D', DB::connection()->getDatabaseName());
    }
}
