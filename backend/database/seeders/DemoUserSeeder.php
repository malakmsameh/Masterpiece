<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DemoUserSeeder extends Seeder
{
    /**
     * Seed clearly named local/demo accounts for admin user-management screens.
     */
    public function run(): void
    {
        foreach ([
            ['Amina', 'female'],
            ['Omar', 'male'],
            ['Lina', 'female'],
            ['Yazan', 'male'],
            ['Noor', 'prefer not to say'],
        ] as [$name, $gender]) {
            User::query()->updateOrCreate(
                ['email' => strtolower($name).'@gmail.com'],
                [
                    'name' => $name,
                    'gender' => $gender,
                    'status' => 'active',
                    'email_verified_at' => now(),
                    'password' => $name.'12345',
                ],
            );
        }
    }
}
