<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new \RuntimeException('Tabkha demo data may only be seeded in local or testing environments.');
        }

		$this->call([
            AdminSeeder::class,
            MiddleEasternDatasetSeeder::class,
            DemoUserSeeder::class,
            UserProfileSeeder::class,
            SubscriptionPlanSeeder::class,
        ]);
    }
}
