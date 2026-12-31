<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable,HasApiTokens;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
		'phone',
		'date_of_birth',
		'gender',
		'status',
		'profile_photo',
        'arabic_style',
        'password',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'two_factor_secret', 'two_factor_recovery_codes', 'two_factor_last_step',
        'google_id', 'google_only',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_secret' => 'encrypted',
            'two_factor_recovery_codes' => 'encrypted:array',
            'two_factor_last_step' => 'integer',
            'google_only' => 'boolean',
        ];
    }

	public function profile()
	{
		return $this->hasOne(UserProfile::class);
	}
	public function savedRecipes()
	{
		return $this->hasMany(UserSavedRecipe::class);
	}
	public function ratings()
	{
		return $this->hasMany(RecipeRating::class);
	}

	public function allergies(): BelongsToMany
	{
		return $this->belongsToMany(Allergy::class, 'user_allergies')
			->withPivot(['severity', 'notes', 'notes_ar'])->withTimestamps();
	}

	public function dietaryPreferences(): BelongsToMany
	{
		return $this->belongsToMany(DietaryPreference::class, 'user_dietary_preferences')->withTimestamps();
	}

    public function dislikedIngredients(): BelongsToMany
    {
        return $this->belongsToMany(Ingredient::class, 'user_disliked_ingredients')->withTimestamps();
    }

    public function mealPlans(): HasMany { return $this->hasMany(MealPlan::class); }
    public function dailyCheckIns(): HasMany { return $this->hasMany(DailyCheckIn::class); }
    public function foodLogs(): HasMany { return $this->hasMany(DailyFoodLog::class); }
    public function waterLogs(): HasMany { return $this->hasMany(WaterLog::class); }
    public function fastingSchedules(): HasMany { return $this->hasMany(FastingSchedule::class); }
    public function fastingSessions(): HasMany { return $this->hasMany(FastingSession::class); }
    public function subscriptions(): HasMany { return $this->hasMany(Subscription::class); }
    public function recipeAssistantConversations(): HasMany { return $this->hasMany(RecipeAssistantConversation::class); }
    public function activeSubscription(): HasMany { return $this->subscriptions()->where('status', 'active')->where(fn ($query) => $query->whereNull('end_date')->orWhere('end_date', '>', now())); }

}
