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
            'user' => $user->only(['id', 'name', 'email', 'phone', 'profile_photo']),
            'token' => $user->createToken('sahtein-user')->plainTextToken,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'The email or password is incorrect.'], 422);
        }
        if ($user->status !== 'active') {
            return response()->json(['message' => 'This account is not currently active.'], 403);
        }

        return response()->json([
            'message' => 'Signed in successfully.',
            'user' => $user->only(['id', 'name', 'email', 'phone', 'profile_photo']),
            'token' => $user->createToken('sahtein-user')->plainTextToken,
        ]);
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
        $profileRequired = $hasProfileInput && ! $user->profile()->exists();
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'phone' => ['sometimes', 'nullable', 'string', 'max:25'],
            'date_of_birth' => ['sometimes', 'nullable', 'date', 'before_or_equal:today'],
            'gender' => ['sometimes', 'in:female,male,prefer not to say'],
            'height_cm' => [$profileRequired ? 'required' : 'sometimes', 'numeric', 'min:50', 'max:260'],
            'current_weight' => [$profileRequired ? 'required' : 'sometimes', 'numeric', 'min:20', 'max:500'],
            'target_weight' => [$profileRequired ? 'required' : 'sometimes', 'numeric', 'min:20', 'max:500'],
            'activity_level' => [$profileRequired ? 'required' : 'sometimes', 'in:light,moderate,active'],
            'fitness_goal' => [$profileRequired ? 'required' : 'sometimes', 'in:lose,maintain,gain,bulk'],
            'daily_calorie_target' => [$profileRequired ? 'required' : 'sometimes', 'integer', 'min:800', 'max:6000'],
            'daily_water_target' => [$profileRequired ? 'required' : 'sometimes', 'integer', 'min:250', 'max:10000'],
        ]);

        $user->fill(collect($data)->only(['name', 'email', 'phone', 'date_of_birth', 'gender'])->all())->save();
        $profileData = collect($data)->only($profileKeys)->all();
        if ($profileData !== []) {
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
