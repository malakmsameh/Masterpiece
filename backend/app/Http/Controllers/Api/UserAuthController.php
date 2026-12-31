<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class UserAuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $user = User::query()->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'status' => 'active',
        ]);

        return response()->json([
            'message' => 'Account created successfully.',
            'user' => $user->only(['id', 'name', 'email', 'phone', 'profile_photo', 'gender', 'arabic_style']),
            'token' => $user->createToken('sahtein-user')->plainTextToken,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'code' => ['nullable', 'string', 'max:40'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'The email or password is incorrect.'], 422);
        }
        if ($user->status !== 'active') {
            return response()->json(['message' => 'This account is not currently active.'], 403);
        }

        $security = app(\App\Services\AccountSecurity::class);
        if ($security->enabled($user) && (empty($data['code']) || ! $security->verify($user, $data['code']))) {
            return response()->json(['requires_two_factor'=>true,'message'=>'Enter a valid authenticator or recovery code.'], empty($data['code']) ? 200 : 422);
        }
        return $this->signedIn($user);
    }

    public function signedIn(User $user, string $tokenName = 'sahtein-user', bool $new = false): JsonResponse
    {
        return response()->json([
            'new_account' => $new,
            'message' => 'Signed in successfully.',
            'user' => $user->only(['id', 'name', 'email', 'phone', 'profile_photo', 'gender', 'arabic_style']),
            'token' => $user->createToken($tokenName)->plainTextToken,
        ])->header('Cache-Control','no-store');
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user()->load('profile')->makeVisible(['phone', 'date_of_birth', 'gender', 'profile_photo']),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $profileKeys = ['height_cm', 'current_weight', 'target_weight', 'activity_level', 'fitness_goal', 'daily_calorie_target', 'daily_water_target'];
        $hasProfileInput = collect($profileKeys)->contains(fn ($key) => $request->exists($key));
        // Older demo databases still use the original non-null profile fields.
        $optionalProfile = $hasProfileInput && collect(\Illuminate\Support\Facades\Schema::getColumns('user_profiles'))
            ->contains(fn (array $column) => $column['name'] === 'fitness_goal' && $column['nullable']);
        $profileRule = $optionalProfile ? ['sometimes', 'nullable']
            : ($hasProfileInput && ! $user->profile()->exists() ? ['required'] : ['sometimes']);
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'phone' => ['sometimes', 'nullable', 'string', 'max:25'],
            'date_of_birth' => ['sometimes', 'nullable', 'date', 'before_or_equal:today'],
            'gender' => ['sometimes', 'in:female,male,prefer not to say'],
            'arabic_style' => ['sometimes', 'in:formal,levantine'],
            'height_cm' => [...$profileRule, 'numeric', 'min:50', 'max:260'],
            'current_weight' => [...$profileRule, 'numeric', 'min:20', 'max:500'],
            'target_weight' => [...$profileRule, 'numeric', 'min:20', 'max:500'],
            'activity_level' => [...$profileRule, 'in:light,moderate,active'],
            'fitness_goal' => [...$profileRule, 'in:'.implode(',', \App\Services\AdultEnergyEstimate::GOALS)],
            'daily_calorie_target' => [...$profileRule, 'integer', 'min:800', 'max:6000'],
            'daily_water_target' => [...$profileRule, 'integer', 'min:250', 'max:10000'],
        ]);

        $user->fill(collect($data)->only(['name', 'email', 'phone', 'date_of_birth', 'gender', 'arabic_style'])->all())->save();
        $profileData = collect($data)->only($profileKeys)->all();
        if ($profileData !== [] && (array_filter($profileData, fn ($value) => $value !== null) !== [] || $user->profile()->exists())) {
            $user->profile()->updateOrCreate(['user_id' => $user->id], $profileData);
        }

        return response()->json([
            'message' => 'Profile updated.',
            'user' => $user->fresh()->load('profile')->makeVisible(['phone', 'date_of_birth', 'gender', 'profile_photo']),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);
        if (! Hash::check($data['current_password'], $request->user()->password)) {
            return response()->json(['message' => 'Your current password is incorrect.'], 422);
        }

        $request->user()->update(['password' => $data['password']]);
        $request->user()->tokens()->where('id', '<>', $request->user()->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Password updated successfully.']);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Signed out successfully.']);
    }
}
