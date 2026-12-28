# Tabkha database audit

Read-only snapshot of the two schemas associated with the current Laravel project. No migrations or seeders were run and no database records or application code were changed.

## Databases and migration coverage

| Database | Tables | Recorded migrations | Foreign keys checked | Orphans |
| --- | ---: | ---: | ---: | ---: |
| masterpiece | 49 | 45 / 49 | 53 | 0 |
| tabkha_demo_final | 54 | 49 / 49 | 61 | 0 |

The Laravel default is masterpiece. The presentation launch overrides it to tabkha_demo_final, and the live recipe API returned 20, matching the demo catalog. The three older demo schemas tabkha_demo_presentation, tabkha_demo_ready and tabkha_demo_showcase also record 45 migrations. Their data was outside the detailed audit. Neither “Sahtein” nor “طلب خدمة” appeared as a schema on the accessible MySQL server. The other local instance on port 3307 denied access to the configured account.

The four missing migrations in masterpiece cover the weekly planner, Stripe test checkout, community posts and community replies.

## Content and integrity

| Check | masterpiece | tabkha_demo_final |
| --- | ---: | ---: |
| Recipes | 26 | 46 |
| Published status | 17 | 20 |
| Published with approved Arabic and English | 0 | 20 |
| Published with all ingredients weighed | 1 | 20 |
| Published with stored calories and core macros | 9 | 20 |
| Ingredients with complete calories and core macros | 57 of 96 | 56 of 81 |

All 20 published demo recipes have a local image on disk and match the current Laravel nutrition calculator within 0.05 in each nutrient's stored unit. Four have a video URL. Playback was outside this audit. Of the 26 demo drafts, 17 have at least one core nutrient missing. The demo's published catalog has six Levantine, five Mediterranean, five international and four Jordanian recipes.

The FK audit found no orphan references. Additional queries found no recipe/ingredient translation ownership mismatch, wrong source locale or recipe for translations, cross-user fasting schedule reference, duplicate active fast or active schedule for a user, reversed meal-plan range, out-of-range planned meal or nonpositive portion in the checked demo records. These are observed outcomes, and some rules are enforced in application code or have no equivalent database constraint.

## Seed coverage

DatabaseSeeder calls the admin, dataset, demo user, profile and subscription plan seeders. PresentationSeeder covers measured bilingual recipes, a demo account, favorites, plans, food logs, fasting and preferences. The community seeder is separate. The ingredient-substitution, rating and saved-recipe seeder classes have empty run methods. Some of those tables have records created by other flows. PresentationSeeder uses direct creates for fixed accounts and recipes, so treat it as fresh database setup until rerun behavior has been addressed.

Proposed next step is a fresh isolated QA database and repeatable scenario seeds. Aim for 10–15 meaningful rows in testing-heavy business tables. Use real cardinality for meal types, plans and other reference catalogs. Exercise session creation, token issuance, queued jobs, checkout callbacks, rate counters, and audit records through tests or normal code paths. Cover all nutrition goals, users with incomplete inputs, allergy and preference cases, expired entitlements, all four recipe/translation states needed for the demo, and portion changes.

## Changes to propose before implementation

1. Recalculate nutrition on the server when an existing recipe is logged or its portion changes. DailyFoodLogController currently stores client-supplied macros even for recipe-based entries. For manually entered foods, design an ingredient breakdown with grams and source snapshots under the existing daily food log.
2. Validate the resulting meal plan after a date-only edit. The update can change the date range without replacing existing meals. Add concurrent-session tests for fasting because the active check and insert are separate.
3. Preserve nutrition provenance for ingredients. The USDA seed file retains FDC IDs, food state and proxy notes; the ingredient table has no source field. Keep unknown nutrients null. Cate­gorize BMI at runtime and keep a common goal/default vocabulary across the profile and weekly planner. The [CDC adult BMI reference](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html) describes screening categories. The [Mifflin–St Jeor paper](https://pubmed.ncbi.nlm.nih.gov/2305711/) describes the resting-energy calculation. Activity multipliers are separate estimates.
4. Build manual weighed food entry before photo estimation. Proposed photo flow generates a private draft of guessed foods and quantities, asks the user to confirm, then uses the same deterministic calculator. A persistent scan table is only needed if images, pending scans, or history must be kept. Define retention and access before storing photos.
5. User allergies are attached to an allergen catalog, but there is no verified ingredient-to-allergen relation. The planner currently declines automatic suggestions for recorded allergies. Keep that behavior until verified mapping, unknown states, and tests exist.
6. Existing plans, entitlements, weekly preferences and usage already support a planner foundation. Validate the current weekly workflow and Stripe test mode before extending durations or implementing paid billing.
7. For commercial recipes, start with original bilingual text and measured recipe tests. Use [USDA FoodData Central](https://fdc.nal.usda.gov/data-documentation/) and traceable local food labels for nutrition. The repository's dataset notes identify existing imported material whose redistribution rights still need review. Check source text and image rights per asset before public reuse.

## Full table and foreign-key inventory

The counts are a snapshot. A dash in a count column means the table is absent. The last column shows outgoing foreign keys deployed in the current demo and their delete rules. Tables can also be linked through incoming keys, polymorphic relations or application rules.

| Table | masterpiece | tabkha_demo_final | Outgoing foreign keys in the demo |
| --- | ---: | ---: | --- |
| `admin_activity_logs` | 6 | 7 | `admin_id` → `admins.id` (CASCADE) |
| `admins` | 2 | 2 | — |
| `ai_generation_quota_counters` | 1 | 5 | — |
| `ai_generation_usages` | 2 | 6 | `user_id` → `users.id` (SET NULL) |
| `ai_prompt_versions` | 0 | 0 | `changed_by_admin_id` → `admins.id` (SET NULL) |
| `ai_prompts` | 0 | 0 | `created_by_admin_id` → `admins.id` (SET NULL), `updated_by_admin_id` → `admins.id` (SET NULL) |
| `allergies` | 9 | 9 | — |
| `cache` | 6 | 22 | — |
| `cache_locks` | 0 | 0 | — |
| `categories` | 9 | 10 | — |
| `community_posts` | — | 6 | `recipe_id` → `recipes.id` (CASCADE), `user_id` → `users.id` (CASCADE) |
| `community_replies` | — | 0 | `community_post_id` → `community_posts.id` (CASCADE), `user_id` → `users.id` (CASCADE) |
| `daily_food_logs` | 0 | 3 | `meal_type_id` → `meal_types.id` (SET NULL), `recipe_id` → `recipes.id` (SET NULL), `user_id` → `users.id` (CASCADE) |
| `dietary_preferences` | 5 | 5 | — |
| `failed_jobs` | 0 | 0 | — |
| `fasting_schedules` | 0 | 1 | `user_id` → `users.id` (CASCADE) |
| `fasting_sessions` | 0 | 2 | `fasting_schedule_id` → `fasting_schedules.id` (SET NULL), `user_id` → `users.id` (CASCADE) |
| `features` | 1 | 2 | — |
| `ingredient_substitutions` | 0 | 0 | `ingredient_id` → `ingredients.id` (CASCADE), `substitute_ingredient_id` → `ingredients.id` (CASCADE) |
| `ingredients` | 96 | 81 | — |
| `job_batches` | 0 | 0 | — |
| `jobs` | 0 | 0 | — |
| `meal_plans` | 0 | 3 | `user_id` → `users.id` (CASCADE) |
| `meal_types` | 5 | 5 | — |
| `migrations` | 45 | 49 | — |
| `password_reset_tokens` | 0 | 0 | — |
| `personal_access_tokens` | 23 | 15 | — |
| `plan_features` | 1 | 2 | `feature_id` → `features.id` (CASCADE), `subscription_plan_id` → `subscription_plans.id` (CASCADE) |
| `planned_meals` | 0 | 5 | `meal_plan_id` → `meal_plans.id` (CASCADE), `meal_type_id` → `meal_types.id` (SET NULL), `recipe_id` → `recipes.id` (SET NULL) |
| `recipe_alternatives` | 0 | 0 | `alternative_recipe_id` → `recipes.id` (CASCADE), `original_recipe_id` → `recipes.id` (CASCADE) |
| `recipe_assistant_conversations` | 11 | 2 | `user_id` → `users.id` (CASCADE) |
| `recipe_assistant_messages` | 14 | 4 | `conversation_id` → `recipe_assistant_conversations.id` (CASCADE) |
| `recipe_dietary_preference` | 25 | 28 | `dietary_preference_id` → `dietary_preferences.id` (CASCADE), `recipe_id` → `recipes.id` (CASCADE) |
| `recipe_ingredient_translations` | 528 | 774 | `recipe_ingredient_id` → `recipe_ingredients.id` (CASCADE), `recipe_translation_id` → `recipe_translations.id` (CASCADE) |
| `recipe_ingredients` | 264 | 387 | `ingredient_id` → `ingredients.id` (RESTRICT), `recipe_id` → `recipes.id` (CASCADE) |
| `recipe_meal_type` | 47 | 67 | `meal_type_id` → `meal_types.id` (CASCADE), `recipe_id` → `recipes.id` (CASCADE) |
| `recipe_ratings` | 0 | 20 | `recipe_id` → `recipes.id` (CASCADE), `user_id` → `users.id` (CASCADE) |
| `recipe_tag` | 57 | 57 | `recipe_id` → `recipes.id` (CASCADE), `tag_id` → `tags.id` (CASCADE) |
| `recipe_translations` | 52 | 92 | `created_by_admin_id` → `admins.id` (SET NULL), `recipe_id` → `recipes.id` (CASCADE), `reviewed_by_admin_id` → `admins.id` (SET NULL), `source_translation_id` → `recipe_translations.id` (SET NULL) |
| `recipes` | 26 | 46 | `admin_id` → `admins.id` (SET NULL), `category_id` → `categories.id` (RESTRICT) |
| `sessions` | 6 | 0 | — |
| `subscription_plans` | 1 | 2 | — |
| `subscriptions` | 0 | 1 | `subscription_plan_id` → `subscription_plans.id` (RESTRICT), `user_id` → `users.id` (CASCADE) |
| `tags` | 6 | 6 | — |
| `test_stripe_checkouts` | — | 0 | `subscription_id` → `subscriptions.id` (SET NULL), `user_id` → `users.id` (CASCADE) |
| `user_allergies` | 0 | 0 | `allergy_id` → `allergies.id` (CASCADE), `user_id` → `users.id` (CASCADE) |
| `user_dietary_preferences` | 0 | 1 | `dietary_preference_id` → `dietary_preferences.id` (CASCADE), `user_id` → `users.id` (CASCADE) |
| `user_disliked_ingredients` | 0 | 0 | `ingredient_id` → `ingredients.id` (CASCADE), `user_id` → `users.id` (CASCADE) |
| `user_profiles` | 5 | 1 | `user_id` → `users.id` (CASCADE) |
| `user_saved_recipes` | 0 | 4 | `recipe_id` → `recipes.id` (CASCADE), `user_id` → `users.id` (CASCADE) |
| `users` | 6 | 6 | — |
| `water_logs` | 0 | 1 | `user_id` → `users.id` (CASCADE) |
| `weekly_planner_preferences` | — | 0 | `user_id` → `users.id` (CASCADE) |
| `weekly_planner_usage` | — | 0 | `user_id` → `users.id` (CASCADE) |
