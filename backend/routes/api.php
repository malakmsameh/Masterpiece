<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\TestBillingController;
use App\Http\Controllers\RecipeController as PublicRecipeController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\IngredientController;
use App\Http\Controllers\Admin\RecipeController as AdminRecipeController;
use App\Http\Controllers\Admin\RecipeTranslationController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Admin\TagController;
use App\Http\Controllers\Admin\AllergyController;
use App\Http\Controllers\Admin\DietaryPreferenceController;
use App\Http\Controllers\Admin\MealTypeController;
use App\Http\Controllers\Admin\ActivityController;
use App\Http\Controllers\Api\ReferenceDataController;
use App\Http\Controllers\Api\UserAuthController;
use App\Http\Controllers\Api\UserSavedRecipeApiController;
use App\Http\Controllers\Api\MealPlanController;
use App\Http\Controllers\Api\DailyFoodLogController;
use App\Http\Controllers\Api\DailyCheckInController;
use App\Http\Controllers\Api\FoodPhotoController;
use App\Http\Controllers\Api\WaterLogController;
use App\Http\Controllers\Api\FastingController;
use App\Http\Controllers\Api\UserDislikedIngredientController;
use App\Http\Controllers\Api\UserPreferenceController;
use App\Http\Controllers\Api\RecipeAssistantController;
use App\Http\Controllers\Api\AiRecipeGeneratorController;
use App\Http\Controllers\Admin\AiPromptController;
use App\Http\Controllers\Admin\AiUsageController;
use App\Http\Middleware\AiGeneratorGuestIdentity;
use Illuminate\Support\Facades\Lang;

Route::get('/translations/{locale}', function (string $locale) {
    abort_unless(in_array($locale, ['ar', 'en'], true), 404);

    return response()->json([
        'locale' => $locale,
        'translations' => Lang::get('ui', [], $locale),
    ])->header('Cache-Control', 'private, no-cache, must-revalidate');
});

Route::get('/lookups', [ReferenceDataController::class, 'index']);
Route::get('/categories', [PublicRecipeController::class, 'categories']);
Route::get('/recipes', [PublicRecipeController::class, 'index']);
Route::get('/recipes/{recipe}', [PublicRecipeController::class, 'show']);
Route::get('/community/posts/{post}/replies', [\App\Http\Controllers\Api\CommunityReadController::class, 'replies'])->whereNumber('post')->middleware('throttle:90,1,community_replies');
Route::get('/community/posts', [\App\Http\Controllers\Api\CommunityReadController::class, 'index'])->middleware('throttle:75,1,community_feed');
Route::get('/recipes/{recipe}/reviews', [\App\Http\Controllers\Api\CommunityReadController::class, 'reviews'])->whereNumber('recipe')->middleware('throttle:75,1,recipe_reviews');
Route::get('/recipes/{recipe}/cook', [\App\Http\Controllers\Api\RecipeCookController::class, 'show'])->whereNumber('recipe')->middleware('throttle:75,1,recipe_cook');

Route::post('/register', [UserAuthController::class, 'register'])->middleware('throttle:5,1');
Route::post('/login', [UserAuthController::class, 'login'])->middleware('throttle:10,1,user_login');
Route::get('/login/google/config', [\App\Http\Controllers\Api\GoogleSignInController::class,'configuration'])->middleware('throttle:15,1,google_config');
Route::post('/login/google', [\App\Http\Controllers\Api\GoogleSignInController::class,'login'])->middleware('throttle:10,1,google_login');
Route::post('/login/google/complete', [\App\Http\Controllers\Api\GoogleSignInController::class,'complete'])->middleware('throttle:10,1,google_complete');

Route::middleware(AiGeneratorGuestIdentity::class)->group(function () {
    Route::get('/ai-recipes/quota', [AiRecipeGeneratorController::class, 'quota'])->middleware('throttle:60,1');
    Route::post('/ai-recipes/generate', [AiRecipeGeneratorController::class, 'generate'])->middleware('throttle:30,1');
});

Route::middleware(['auth:sanctum', 'user.active'])->group(function () {
    Route::get('/user', [UserAuthController::class, 'me']);
    Route::get('/user/two-factor', [\App\Http\Controllers\Api\AccountSecurityController::class,'status'])->middleware('throttle:10,1,user_security');
    Route::post('/user/two-factor/start', [\App\Http\Controllers\Api\AccountSecurityController::class,'start'])->middleware('throttle:10,1,user_security');
    Route::post('/user/two-factor/confirm', [\App\Http\Controllers\Api\AccountSecurityController::class,'confirm'])->middleware('throttle:10,1,user_security');
    Route::delete('/user/two-factor', [\App\Http\Controllers\Api\AccountSecurityController::class,'disable'])->middleware('throttle:10,1,user_security');
    Route::post('/user/nutrition-goals/preview', \App\Http\Controllers\Api\NutritionGoalController::class)->middleware('throttle:20,1');
    Route::get('/user/recipe-assistant/conversations', [RecipeAssistantController::class, 'conversations']);
    Route::post('/user/recipe-assistant/conversations', [RecipeAssistantController::class, 'createConversation']);
    Route::get('/user/recipe-assistant/conversations/{conversation}', [RecipeAssistantController::class, 'showConversation']);
    Route::delete('/user/recipe-assistant/conversations/{conversation}', [RecipeAssistantController::class, 'deleteConversation']);
    Route::post('/user/recipe-assistant/conversations/{conversation}/messages', [RecipeAssistantController::class, 'sendMessage'])->middleware('throttle:20,1');
    Route::post('/recipe-assistant/search', [RecipeAssistantController::class, 'search'])->middleware('throttle:20,1');
    Route::post('/user/ai-recipes/generate', [AiRecipeGeneratorController::class, 'generate'])->middleware(['throttle:10,1', AiGeneratorGuestIdentity::class]);
    Route::patch('/user', [UserAuthController::class, 'update']);
    Route::put('/user/password', [UserAuthController::class, 'updatePassword']);
    Route::post('/logout', [UserAuthController::class, 'logout']);
    Route::get('/user/favorites', [UserSavedRecipeApiController::class, 'index']);
    Route::get('/user/favorites/{recipe}', [UserSavedRecipeApiController::class, 'show']);
    Route::post('/user/favorites/{recipe}', [UserSavedRecipeApiController::class, 'store']);
    Route::delete('/user/favorites/{recipe}', [UserSavedRecipeApiController::class, 'destroy']);
    Route::apiResource('/user/meal-plans', MealPlanController::class);
    Route::post('/user/community/posts', [\App\Http\Controllers\Api\CommunityWriteController::class, 'createPost'])->middleware('throttle:5,1,community_post_write');
    Route::post('/user/community/posts/{post}/replies', [\App\Http\Controllers\Api\CommunityWriteController::class, 'createReply'])->whereNumber('post')->middleware('throttle:15,1,community_reply_write');
    Route::delete('/user/community/posts/{post}', [\App\Http\Controllers\Api\CommunityWriteController::class, 'deletePost'])->whereNumber('post')->middleware('throttle:15,1,community_post_delete');
    Route::delete('/user/community/posts/{post}/replies/{reply}', [\App\Http\Controllers\Api\CommunityWriteController::class, 'deleteReply'])->whereNumber(['post','reply'])->middleware('throttle:15,1,community_reply_delete');
    Route::get('/user/recipes/{recipe}/review', [\App\Http\Controllers\Api\CommunityWriteController::class, 'myReview'])->whereNumber('recipe');
    Route::put('/user/recipes/{recipe}/review', [\App\Http\Controllers\Api\CommunityWriteController::class, 'saveReview'])->whereNumber('recipe')->middleware('throttle:10,1,recipe_review_write');
    Route::delete('/user/recipes/{recipe}/review', [\App\Http\Controllers\Api\CommunityWriteController::class, 'deleteReview'])->whereNumber('recipe')->middleware('throttle:10,1,recipe_review_delete');
    Route::get('/user/test-billing', [TestBillingController::class,'status']);
    Route::post('/user/test-billing/checkout', [TestBillingController::class,'start'])->middleware('throttle:8,1,stripe_checkout');
    Route::post('/user/test-billing/verify', [TestBillingController::class,'verify'])->middleware('throttle:12,1,stripe_verify');
    Route::post('/user/test-billing/portal', [TestBillingController::class,'portal'])->middleware('throttle:6,1,stripe_portal');
    Route::get('/user/weekly-planner', [\App\Http\Controllers\Api\WeeklyMealPlannerController::class, 'status']);
    Route::get('/user/weekly-planner/sample', [\App\Http\Controllers\Api\WeeklyMealPlannerController::class, 'sample'])->middleware('throttle:15,1');
    Route::put('/user/weekly-planner/preferences', [\App\Http\Controllers\Api\WeeklyMealPlannerController::class, 'preferences'])->middleware('throttle:20,1,weekly_preferences');
    Route::post('/user/weekly-planner/trial', [\App\Http\Controllers\Api\WeeklyMealPlannerController::class, 'trial'])->middleware('throttle:4,1,weekly_trial');
    Route::post('/user/weekly-planner/preview', [\App\Http\Controllers\Api\WeeklyMealPlannerController::class, 'preview'])->middleware('throttle:6,1,weekly_preview');
    Route::get('/user/daily-check-ins', [DailyCheckInController::class, 'index'])->middleware('throttle:60,1');
    Route::put('/user/daily-check-ins/{date}', [DailyCheckInController::class, 'save'])->middleware('throttle:30,1');
    Route::delete('/user/daily-check-ins/{date}', [DailyCheckInController::class, 'destroy'])->middleware('throttle:30,1');
    Route::get('/user/food-logs', [DailyFoodLogController::class, 'index']);
    Route::get('/user/food-scans', [FoodPhotoController::class, 'status'])->middleware('throttle:60,1');
    Route::post('/user/food-scans', [FoodPhotoController::class, 'scan'])->middleware('throttle:6,1');
    Route::post('/user/food-logs/preview', [DailyFoodLogController::class, 'preview'])->middleware('throttle:90,1');
    Route::post('/user/food-logs', [DailyFoodLogController::class, 'store']);
    Route::patch('/user/food-logs/{foodLog}', [DailyFoodLogController::class, 'update']);
    Route::delete('/user/food-logs/{foodLog}', [DailyFoodLogController::class, 'destroy']);
    Route::get('/user/water-logs', [WaterLogController::class, 'index']);
    Route::post('/user/water-logs', [WaterLogController::class, 'store']);
    Route::put('/user/water-logs/today', [WaterLogController::class, 'replaceToday']);
    Route::delete('/user/water-logs/{waterLog}', [WaterLogController::class, 'destroy']);
    Route::get('/user/fasting/schedule', [FastingController::class, 'showSchedule']);
    Route::put('/user/fasting/schedule', [FastingController::class, 'saveSchedule']);
    Route::get('/user/fasting/sessions', [FastingController::class, 'sessions']);
    Route::post('/user/fasting/sessions', [FastingController::class, 'start']);
    Route::patch('/user/fasting/sessions/{session}/finish', [FastingController::class, 'finish']);
    Route::get('/user/disliked-ingredients', [UserDislikedIngredientController::class, 'index']);
    Route::put('/user/disliked-ingredients', [UserDislikedIngredientController::class, 'sync']);
    Route::delete('/user/disliked-ingredients/{ingredient}', [UserDislikedIngredientController::class, 'destroy']);
    Route::get('/user/preferences', [UserPreferenceController::class, 'index']);
    Route::put('/user/preferences', [UserPreferenceController::class, 'update']);
});

Route::post('/admin/login', [AdminAuthController::class, 'login'])->middleware('throttle:5,1,admin_login');

Route::prefix('admin')->middleware(['auth:sanctum', 'admin.token', 'admin.activity'])->group(function () {
    Route::get('/me', [AdminAuthController::class, 'me']);
    Route::get('/two-factor', [\App\Http\Controllers\Api\AccountSecurityController::class,'status'])->middleware('throttle:10,1,admin_security');
    Route::post('/two-factor/start', [\App\Http\Controllers\Api\AccountSecurityController::class,'start'])->middleware('throttle:10,1,admin_security');
    Route::post('/two-factor/confirm', [\App\Http\Controllers\Api\AccountSecurityController::class,'confirm'])->middleware('throttle:10,1,admin_security');
    Route::delete('/two-factor', [\App\Http\Controllers\Api\AccountSecurityController::class,'disable'])->middleware('throttle:10,1,admin_security');
    Route::patch('/me', [AdminAuthController::class, 'updateProfile']);
    Route::put('/password', [AdminAuthController::class, 'updatePassword']);
    Route::post('/logout', [AdminAuthController::class, 'logout']);
	Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/dashboard/engagement', [DashboardController::class, 'engagement'])->middleware('throttle:30,1');
	Route::get('/activity', [ActivityController::class, 'index']);
	Route::apiResource('categories', CategoryController::class);
	Route::apiResource('ingredients', IngredientController::class);
	Route::apiResource('recipes', AdminRecipeController::class);
	Route::get('lookups', [ReferenceDataController::class, 'adminIndex']);
	Route::get('ai-prompts', [AiPromptController::class, 'index']);
	Route::get('ai-usage', [AiUsageController::class, 'index']);
	Route::get('ai-prompts/{feature}/history', [AiPromptController::class, 'history']);
	Route::put('ai-prompts/{feature}', [AiPromptController::class, 'update']);
	Route::post('ai-prompts/{feature}/restore-default', [AiPromptController::class, 'restoreDefault']);
	Route::post('ai-prompts/{feature}/restore-version', [AiPromptController::class, 'restoreVersion']);
	Route::get('recipes/{recipe}/translations', [RecipeTranslationController::class, 'index']);
	Route::post('recipes/{recipe}/translations/{locale}/generate', [RecipeTranslationController::class, 'generate'])->middleware('throttle:10,1');
	Route::put('recipes/{recipe}/translations/{locale}', [RecipeTranslationController::class, 'update']);
	Route::post('recipes/{recipe}/translations/{locale}/submit', [RecipeTranslationController::class, 'submit']);
	Route::post('recipes/{recipe}/translations/{locale}/approve', [RecipeTranslationController::class, 'approve']);
	Route::post('recipes/{recipe}/translations/{locale}/reject', [RecipeTranslationController::class, 'reject']);
	Route::get('users', [AdminUserController::class, 'index']);
	Route::get('users/{user}', [AdminUserController::class, 'show']);
	Route::patch('users/{user}/status', [AdminUserController::class, 'updateStatus']);
	Route::apiResource('tags', TagController::class);
	Route::apiResource('allergies', AllergyController::class);
	Route::apiResource('dietary-preferences', DietaryPreferenceController::class);
	Route::apiResource('meal-types', MealTypeController::class);
});

Route::get('/test-billing/plans', [TestBillingController::class,'plans']);
Route::post('/test-billing/webhook', [TestBillingController::class,'webhook']);
