<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiPrompt;
use App\Models\AiPromptVersion;
use App\Services\AiPromptService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AiPromptController extends Controller
{
    public function index(AiPromptService $service): JsonResponse
    {
        $features = collect(AiPromptService::FEATURES)->map(function (string $feature) use ($service): array {
            $current = $service->current($feature);
            return ['feature' => $feature, ...$current];
        });

        return response()->json(['features' => $features]);
    }

    public function history(string $feature): JsonResponse
    {
        $this->assertFeature($feature);
        $history = AiPromptVersion::query()->where('feature', $feature)
            ->with('changedByAdmin:id,name')->orderByDesc('version')->limit(100)->get();

        return response()->json(['feature' => $feature, 'versions' => $history]);
    }

    public function update(Request $request, string $feature, AiPromptService $service): JsonResponse
    {
        $this->assertFeature($feature);
        $data = $request->validate(['prompt' => ['required', 'string', 'min:30', 'max:12000']]);
        $this->assertNoCredentialText($data['prompt']);
        $active = AiPrompt::query()->where('feature', $feature)->first();
        $nextVersion = ($active?->version ?? 0) + 1;

        $saved = DB::transaction(function () use ($request, $feature, $data, $active, $nextVersion): AiPrompt {
            $prompt = $active ?? new AiPrompt(['feature' => $feature, 'created_by_admin_id' => $request->user()->id]);
            $prompt->prompt = trim($data['prompt']);
            $prompt->version = $nextVersion;
            $prompt->updated_by_admin_id = $request->user()->id;
            $prompt->save();
            $prompt->versions()->create([
                'feature' => $feature,
                'version' => $nextVersion,
                'prompt' => $prompt->prompt,
                'action' => 'updated',
                'changed_by_admin_id' => $request->user()->id,
            ]);
            return $prompt;
        });

        return response()->json(['feature' => $feature, 'active_version' => $saved->version, 'prompt' => $saved->prompt, 'message' => 'Prompt saved. Future requests will use it.']);
    }

    public function restoreDefault(Request $request, string $feature, AiPromptService $service): JsonResponse
    {
        $this->assertFeature($feature);
        $prompt = $service->defaults()[$feature];
        $active = AiPrompt::query()->where('feature', $feature)->first();
        $version = ($active?->version ?? 0) + 1;
        $saved = $this->activateVersion($request, $feature, $prompt, $version, 'default_restored');

        return response()->json(['feature' => $feature, 'active_version' => $saved->version, 'prompt' => $saved->prompt, 'message' => 'Default prompt restored as a new version.']);
    }

    public function restoreVersion(Request $request, string $feature): JsonResponse
    {
        $this->assertFeature($feature);
        $data = $request->validate([
            'version' => ['required', 'integer', 'min:1', 'exists:ai_prompt_versions,version'],
        ]);
        $previous = AiPromptVersion::query()->where('feature', $feature)->where('version', $data['version'])->first();
        if (! $previous) throw ValidationException::withMessages(['version' => 'That prompt version does not exist for this AI feature.']);
        $active = AiPrompt::query()->where('feature', $feature)->first();
        $version = ($active?->version ?? 0) + 1;
        $saved = $this->activateVersion($request, $feature, $previous->prompt, $version, 'restored', $previous->version);

        return response()->json(['feature' => $feature, 'active_version' => $saved->version, 'prompt' => $saved->prompt, 'message' => 'Previous prompt restored as a new active version.']);
    }

    private function activateVersion(Request $request, string $feature, string $text, int $version, string $action, ?int $restoredFrom = null): AiPrompt
    {
        return DB::transaction(function () use ($request, $feature, $text, $version, $action, $restoredFrom): AiPrompt {
            $prompt = AiPrompt::query()->firstOrNew(['feature' => $feature]);
            $prompt->created_by_admin_id ??= $request->user()->id;
            $prompt->prompt = $text;
            $prompt->version = $version;
            $prompt->updated_by_admin_id = $request->user()->id;
            $prompt->save();
            $prompt->versions()->create([
                'feature' => $feature, 'version' => $version, 'prompt' => $text,
                'action' => $action, 'restored_from_version' => $restoredFrom,
                'changed_by_admin_id' => $request->user()->id,
            ]);
            return $prompt;
        });
    }

    private function assertFeature(string $feature): void
    {
        abort_unless(in_array($feature, AiPromptService::FEATURES, true), 404);
    }

    private function assertNoCredentialText(string $prompt): void
    {
        if (preg_match('/(?:gsk_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{20,})/', $prompt)) {
            throw ValidationException::withMessages(['prompt' => 'Do not put API keys or credentials in prompts.']);
        }
    }
}
