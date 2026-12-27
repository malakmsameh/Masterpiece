<?php

namespace App\Services;

class GroqChatService
{
    public function __construct(private readonly AiCompletionService $ai) {}

    public function reply(string $message, array $recipes, array $history = [], array $allergens = [], string $locale = 'en'): ?string
    {
        return $this->ai->text('chatbot', [
            'user_message' => $message,
            'database_recipes' => $recipes,
            'excluded_allergens' => $allergens,
        ], $history, $locale);
    }
}
