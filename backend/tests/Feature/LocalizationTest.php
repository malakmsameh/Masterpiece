<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class LocalizationTest extends TestCase
{
    public function test_arabic_interface_dictionary_is_available_from_laravel(): void
    {
        $this->getJson('/api/translations/ar')
            ->assertOk()
            ->assertJsonPath('locale', 'ar')
            ->assertJsonPath('translations.Home', 'الرئيسية')
            ->assertJsonPath('translations.Tabkha recipe helper', 'مساعد وصفات طبخة')
            ->assertJsonFragment(['No published recipes yet.' => 'لا توجد وصفات منشورة حتى الآن.']);
    }

    public function test_english_dictionary_returns_the_source_interface_strings(): void
    {
        $this->getJson('/api/translations/en')
            ->assertOk()
            ->assertJsonPath('locale', 'en')
            ->assertJsonPath('translations.Home', 'Home');
    }

    public function test_unknown_locales_are_rejected(): void
    {
        $this->getJson('/api/translations/fr')->assertNotFound();
    }

    public function test_public_lookups_can_return_only_requested_groups(): void
    {
        Schema::create('categories', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('name_ar');
        });
        Schema::create('meal_types', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('name_ar');
            $table->string('slug');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
        });

        try {
            $this->getJson('/api/lookups?locale=ar&groups=categories,meal_types')
                ->assertOk()
                ->assertJsonPath('locale', 'ar')
                ->assertJsonStructure(['categories', 'meal_types'])
                ->assertJsonMissingPath('ingredients')
                ->assertJsonMissingPath('allergies')
                ->assertJsonMissingPath('dietary_preferences');
        } finally {
            Schema::dropIfExists('meal_types');
            Schema::dropIfExists('categories');
        }
    }

    public function test_public_lookups_reject_unknown_groups(): void
    {
        $this->getJson('/api/lookups?groups=recipes')
            ->assertUnprocessable();
    }
}
