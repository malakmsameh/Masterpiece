# Tabkha presentation demo

The verified demo is at http://127.0.0.1:8096 and uses `tabkha_demo_final`. The original app and MySQL database retain their existing configuration.

## Start and sign in

Run from the repository root in PowerShell. Enter a local demo password of at least 12 characters when prompted. Use it for `cook@tabkha.test` and `admin@tabkha.test` on their respective sign-in screens.

```powershell
Set-Location backend
$env:TABKHA_DEMO_PASSWORD = Read-Host "Demo account password" -MaskInput
php setup-presentation.php tabkha_demo_final --set-password
Remove-Item Env:TABKHA_DEMO_PASSWORD
$env:DB_DATABASE = 'tabkha_demo_final'
php -S 127.0.0.1:8096 -t ../frontend presentation-router.php
```

If the demo server is already running, skip the last two lines. For a fresh copy, run `php setup-presentation.php tabkha_demo_rehearsal` without `--set-password` while the demo password is set, then start the server with that database name. The setup refuses existing names for migrations and seeding. The development server is for local use.

## What the demo shows

- Twenty published recipes in Arabic and English across four cuisines. The catalog uses local recipe images, with four reused reference photos and sixteen generated dish illustrations in a photographic style. Imported drafts remain out of the public catalog.
- Four recipes link to related YouTube cooking tutorials. Recipes without a tutorial omit that section. Run `php setup-presentation.php tabkha_demo_final --refresh-media` from `backend` to reload presentation media without reseeding.
- A demo cook with favorites, a weekly plan, food logs, a fasting schedule and a manually set maintenance goal and vegetarian preference.
- On a recipe detail page, enter a portion count and select **Preview portions**. Laravel sums the nutrients from edible ingredient weights, divides by the recipe yield and scales to the selected servings. The preview also scales the serving-equivalent weights and can carry the count into the meal-plan form. The instructions and shared recipe remain intact.

Ingredient references are recorded in [ingredient_nutrition_usda.json](database/seeders/data/ingredient_nutrition_usda.json), including source food descriptions and known proxies. Most values come from [USDA FoodData Central SR Legacy](https://fdc.nal.usda.gov/download-datasets/). Gram weights for chicken and grains refer to the raw or dry ingredient, and legume weights refer to cooked, drained beans. Unmeasured volumes and missing nutrient values leave the affected totals unknown. Minor differences in displayed totals can occur when each result is rounded separately.

The existing profile stores birth date, weight, height, target weight, activity, goals, dietary preferences and allergies. This demo keeps calorie goals user-entered. Automatic energy targets, goal-based recommendations, substitutions, automatic food-log recalculation and live AI checks were deferred. The demo uses the existing schema.
