# Nutrition QA demo

The original MySQL database and the presentation database on port 8096 were kept intact. The upgraded copy is `tabkha_demo_2`.

## Start the isolated copy

From the repository root, in Windows PowerShell:

```powershell
Set-Location backend
$env:DB_DATABASE = 'tabkha_demo_2'
$env:XDEBUG_MODE = 'off'
php artisan config:clear
php -S 127.0.0.1:8097 -t ../frontend presentation-router.php
```

Use the existing demo sign-in on port 8097. The 12 extra users ending in `@tabkha.test` are deterministic scenario accounts with randomized passwords by default. To create QA accounts with known passwords on a fresh copy of this fixture set, set `TABKHA_QA_PASSWORD` to a local test password of at least 12 characters before running `NutritionQaSeeder`. Reruns preserve existing passwords. Both nutrition seeders are restricted to local MySQL and the exact `tabkha_demo_2` name.

## Backend behavior

- Catalog food logs calculate calories and macros from the recipe and portion. Historical totals stay stable on notes-only edits.
- For a weighed meal, send `POST /api/user/food-logs` with a valid user token, `consumed_at`, `servings`, and `items`, such as `[{"ingredient_id": 123, "grams": 50}]` using a real ingredient ID. Grams are the total consumed. The endpoint stores ingredient snapshots and rejects incomplete catalog nutrition. A portion change on a weighed log requires submitting its updated weights. Recipe entries and weighed entries are separate input modes.
- BMI preview includes an adult screening category and accepts the balanced goal. It continues to require explicit adult confirmation, and returns estimated energy without writing a calorie target.
- Four original bilingual drafts are in the admin review queue. They use catalog references and weighed ingredients. Their publication, photos, and cooking trials are pending review.
- Photograph uploads, food recognition, and weighed-entry controls in the frontend are outside this backend update. The existing allergy safeguard remains in effect for automatic meal plans.

To refresh development caches for this copy, run `php artisan config:clear`, `php artisan view:clear`, and `php artisan cache:clear database` with the demo database environment above. The archived Composer vendor directories were removed. Active Laravel dependencies were kept. If an archived project is needed, its dependencies can be restored with Composer using its lockfile.
