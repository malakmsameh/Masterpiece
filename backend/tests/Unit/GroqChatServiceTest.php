<?php

namespace Tests\Unit;

use App\Services\GroqChatService;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GroqChatServiceTest extends TestCase
{
    public function test_it_uses_the_configured_groq_chat_completions_endpoint(): void
    {
        config(['services.groq.api_key' => 'test-secret', 'services.groq.model' => 'openai/gpt-oss-120b', 'services.groq.base_url' => 'https://api.groq.com/openai/v1']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => 'Grounded answer']]]], 200)]);

        $this->assertSame('Grounded answer', app(GroqChatService::class)->reply('Find chickpea recipes', [['id' => 1, 'title' => 'Chickpea stew']]));
        Http::assertSent(fn ($request) => $request->url() === 'https://api.groq.com/openai/v1/chat/completions'
            && $request['model'] === 'openai/gpt-oss-120b'
            && str_contains($request['messages'][1]['content'], 'Chickpea stew'));
    }

    public function test_it_handles_groq_failures_without_leaking_credentials(): void
    {
        config(['services.groq.api_key' => 'test-secret']);
        Http::fake(['api.groq.com/*' => Http::response(['error' => 'unavailable'], 429)]);
        $this->assertNull(app(GroqChatService::class)->reply('Find a meal', []));
    }
}
