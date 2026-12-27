<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use App\Models\AdminActivityLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LogAdminActivity
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $admin = $request->user();

        if (! $admin instanceof Admin || $response->getStatusCode() >= 400
            || ! in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
            return $response;
        }

        $segments = $request->segments();
        $resource = $segments[0] === 'api' ? ($segments[2] ?? 'admin') : ($segments[1] ?? 'admin');
        $label = match ($resource) {
            'categories' => 'category',
            'ingredients' => 'ingredient',
            'recipes' => 'recipe',
            'tags' => 'tag',
            'allergies' => 'allergy',
            'meal-types' => 'meal type',
            'dietary-preferences' => 'dietary preference',
            'users' => 'user',
            'me' => 'admin profile',
            'password' => 'admin password',
            'logout' => 'admin session',
            default => str($resource)->replace('-', ' ')->title()->toString(),
        };
        $action = match ($request->method()) {
            'POST' => 'created',
            'PUT', 'PATCH' => 'updated',
            'DELETE' => 'deleted',
        };

        $subject = collect($request->route()?->parameters() ?? [])->first();
        $subjectId = is_object($subject) && method_exists($subject, 'getKey')
            ? $subject->getKey()
            : (is_numeric($subject) ? (int) $subject : null);
        $subjectLabel = null;

        if ($resource === 'logout') {
            $action = 'signed out';
        } elseif ($request->method() !== 'DELETE') {
            $payload = json_decode($response->getContent() ?: '', true);
            if (is_array($payload)) {
                foreach (['category', 'ingredient', 'recipe', 'tag', 'allergy', 'meal_type', 'dietary_preference', 'user', 'admin'] as $key) {
                    if (isset($payload[$key]) && is_array($payload[$key])) {
                        $subjectLabel = $payload[$key]['name'] ?? $payload[$key]['title'] ?? null;
                        $subjectId ??= $payload[$key]['id'] ?? null;
                        break;
                    }
                }
            }
        }

        AdminActivityLog::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'subject_type' => $label,
            'subject_id' => $subjectId,
            'description' => trim(ucfirst($action).' '.$label.($subjectLabel ? ': '.$subjectLabel : ($subjectId ? ' #'.$subjectId : ''))),
            'ip_address' => $request->ip(),
        ]);

        return $response;
    }
}
