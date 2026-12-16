<?php

namespace Tests\Feature;

use Tests\TestCase;

class LocalizationTest extends TestCase
{
    public function test_arabic_interface_dictionary_is_available_from_laravel(): void
    {
        $this->getJson('/api/translations/ar')
            ->assertOk()
            ->assertJsonPath('locale', 'ar')
            ->assertJsonPath('translations.Home', 'الرئيسية');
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
}
