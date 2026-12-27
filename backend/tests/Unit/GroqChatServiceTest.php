<?php

namespace Tests\Unit;

use App\Services\GroqChatService;
use Illuminate\Support\Facades\Http;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GroqChatServiceTest extends TestCase
{
    use RefreshDatabase;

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

    public function test_chat_uses_the_active_admin_managed_prompt(): void
    {
        config(['services.groq.api_key' => 'test-secret']);
        \App\Models\AiPrompt::create(['feature' => 'chatbot', 'prompt' => 'Be exceptionally brief.', 'version' => 1]);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => 'Short answer']]]], 200)]);

        $this->assertSame('Short answer', app(GroqChatService::class)->reply('Find food', [], [], [], 'en'));
        Http::assertSent(fn ($request) => str_contains($request['messages'][0]['content'], 'Be exceptionally brief.')
            && str_contains($request['messages'][0]['content'], 'Protected Tabkha requirements'));
    }

    public function test_structured_completions_capture_token_usage_and_only_estimate_cost_with_configured_prices(): void
    {
        config(['services.groq.api_key' => 'test-secret', 'ai.cost_per_million_input' => 0.5, 'ai.cost_per_million_output' => 1.0]);
        Http::fake(['api.groq.com/*' => Http::response([
            'choices' => [['message' => ['content' => '{"ok":true}']]],
            'usage' => ['prompt_tokens' => 1000, 'completion_tokens' => 2000, 'total_tokens' => 3000],
        ], 200)]);

        $result = app(\App\Services\AiCompletionService::class)->jsonWithUsage('public_recipe_generator', ['mode' => 'describe'], 'en');
        $this->assertSame(['ok' => true], $result['data']);
        $this->assertSame(3000, $result['total_tokens']);
        $this->assertSame(0.0025, $result['estimated_cost']);
    }

    public function test_structured_completion_can_enforce_a_strict_json_schema(): void
    {
        config(['services.groq.api_key' => 'test-secret', 'services.groq.base_url' => 'https://api.groq.com/openai/v1']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => '{"title":"Mansaf"}']]]], 200)]);
        $schema = ['type' => 'object', 'additionalProperties' => false, 'properties' => ['title' => ['type' => 'string']], 'required' => ['title']];

        $result = app(\App\Services\AiCompletionService::class)->jsonWithUsage('recipe_translator', [], 'en', $schema);

        $this->assertSame(['title' => 'Mansaf'], $result['data']);
        Http::assertSent(fn ($request) => $request['response_format']['type'] === 'json_schema'
            && $request['response_format']['json_schema']['strict'] === true
            && $request['response_format']['json_schema']['schema'] === $schema);
    }
}
