# Tabkha presentation handoff

## Start and sign in

The demo has clean URLs: /, /recipes, /login (users), /admin/login (admins), and /admin/dashboard. Old /pages/*.html bookmarks redirect, preserving filters and record IDs. The routes do not change credentials or API endpoints.

If running the frontend and API separately, start the frontend from the project root with:
    php -S 127.0.0.1:5500 -t frontend backend/frontend-router.php

Keep the Laravel API on port 8000 for this split setup. A bare php -S command or static hosting without a routing adapter does not provide clean URLs. The complete demo on 8096 uses the isolated demo DB and does not need a second API server.

The working demo is at http://127.0.0.1:8096. If it opens, leave it running. The router serves the frontend and Laravel API on the same origin. It uses local MySQL at 127.0.0.1:3306 and overrides only the database name for the demo process. Keep the original database settings in `backend/.env`.

To start after a reboot or restart, use a normal Windows PowerShell with outbound HTTPS access. From the repository root:

```powershell
Set-Location backend
$env:DB_DATABASE = 'tabkha_demo_final'
$env:XDEBUG_MODE = 'off'
php -S 127.0.0.1:8096 -t ../frontend presentation-router.php
```

Stop only that demo server with Ctrl+C in its owning terminal before restarting. If the port is busy and the demo is already healthy, keep using it. Keep Wamp MySQL running and Laravel configuration uncached. A quick health check is `(Invoke-RestMethod 'http://127.0.0.1:8096/api/recipes?locale=en').total`, which should return **20**.

- Cook: [user sign-in](http://127.0.0.1:8096/pages/login.html), `cook@tabkha.test`.
- Administrator: [admin sign-in](http://127.0.0.1:8096/pages/admin-login.html), `admin@tabkha.test`.
- Use the local demo password previously set. If unknown, run the following in a separate PowerShell from the repository root. This changes only the two demo passwords and does not require a server restart.

```powershell
Set-Location backend
Remove-Item Env:DB_DATABASE -ErrorAction SilentlyContinue
$env:TABKHA_DEMO_PASSWORD = Read-Host 'Choose a demo password (12+ characters)' -MaskInput
php setup-presentation.php tabkha_demo_final --set-password
Remove-Item Env:TABKHA_DEMO_PASSWORD
```

## Groq and the 10-minute walkthrough

Keep the existing `backend/.env` private. The working settings are `AI_PROVIDER=groq`, `GROQ_BASE_URL=https://api.groq.com/openai/v1`, `GROQ_MODEL=openai/gpt-oss-120b`, and an authorized `GROQ_API_KEY`. The default connection and request timeouts are 5 and 24 seconds. Preserve the Windows native CA fallback in [AiCompletionService.php](app/Services/AiCompletionService.php). PHP uses the Windows certificate store when its configured cURL CA bundle is unreadable. TLS verification stays enabled.

1. **AI Chef, 2 minutes.** Sign in as the cook and open the floating assistant. Ask for a tahini substitute for hummus and how to adjust texture. Follow up in Arabic with «ما البديل الأول الذي اقترحته؟» to show context.
2. **AI recipe generation, 3 minutes.** Open the [generator](http://127.0.0.1:8096/pages/ai-generator.html), choose **Use my ingredients** and **Use only ingredients I have**, then enter 280 g cooked chickpeas, 20 g olive oil, and 30 g lemon juice for two servings. Show the instructions, measured quantities, and the estimated per-serving nutrition if all ingredients match catalog references.
3. **Admin translation, 4 minutes.** In the admin recipe list, create a disposable draft in one language with an existing ingredient and unit. Open **View / translations**, choose the other language, and select **Generate translation from AR/EN**. Compare the source and proposal, edit it, save it (confirm overwrite if prompted), and submit it for review. Approve both the source and target translations through their review tabs, then set the recipe status to **Published** in the recipe editor. Check both locales in the public catalog. Delete only the disposable draft/recipe after the demo.

If AI falls back or gives HTTP 502, first check that the demo was started from normal PowerShell with outbound access. A credential-free `curl.exe --connect-timeout 5 --max-time 10 -sS -o NUL -w '%{http_code}' https://api.groq.com/openai/v1/models` should return **401** when the service is reachable. Check `backend/storage/logs/laravel.log` for the latest AI failure and distinguish a connection or certificate failure from an authenticated 401/403 or quota 429. Keep the existing key, model and TLS settings unless the logged failure identifies an account or configuration problem. If Groq is unavailable, continue with the seeded bilingual recipes and measured portion planner.

## Backup and restore

Dump only the demo schema. Keep the dump private because it contains account and application data. From an ordinary PowerShell, use the existing local MySQL login and enter its password at the prompt.

```powershell
$mysqlBin = 'C:\wamp64\bin\mysql\mysql8.4.7\bin'
$backupName = 'tabkha_demo_final-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.sql'
$backupPath = Join-Path (Get-Location).Path $backupName
& "$mysqlBin\mysqldump.exe" -h 127.0.0.1 -P 3306 -u root -p --single-transaction --no-tablespaces --set-gtid-purged=OFF --skip-add-drop-table "--result-file=$backupPath" tabkha_demo_final
if ($LASTEXITCODE -ne 0 -or (Get-Item $backupPath).Length -eq 0) { throw 'Demo backup did not complete.' }
```

Restore only into a **new** isolated schema. In the directory containing the dump, set `$backupName` to the chosen filename if it is not already set. If the target exists, choose another unused `tabkha_demo_*` name.

```powershell
& "$mysqlBin\mysql.exe" -h 127.0.0.1 -P 3306 -u root -p --execute='CREATE DATABASE tabkha_demo_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
if ($LASTEXITCODE -ne 0) { throw 'Restore target was not created. Import aborted.' }
& "$mysqlBin\mysql.exe" -h 127.0.0.1 -P 3306 -u root -p --database=tabkha_demo_restore "--execute=source $backupName"
if ($LASTEXITCODE -ne 0) { throw 'Restore import failed.' }
```

When you are ready to test the restored copy, stop only the demo server and run the startup commands with `DB_DATABASE=tabkha_demo_restore`. Verify the catalog count before using it. Do not run migrations or seeders over the restored copy. Keep code and local recipe media backed up separately, with secrets excluded.

## Checkpoint for tomorrow

- Demo data: 20 bilingual published recipes with local images, four related tutorial links, saved recipes, meals, logs, fasting and profile preferences. Temporary QA records were cleaned up.
- Verified live in the browser: English substitution advice, Arabic contextual follow-up, and measured ingredient-only recipe generation with deterministic nutrition. Both translation directions passed live API generation, editing, approval and publication checks. The admin review browser workflow and regeneration were not exercised end to end.
- Generated recipes are previews with no save or meal-plan handoff. Unmatched ingredients or measurements yield unavailable nutrition. AI meal-plan generation remains unavailable. Profile estimates are optional adult maintenance estimates, with editable targets.
- Previously recorded checks: 56 regression tests at the admin CRUD checkpoint and 32 focused tests after the final AI changes. No schema changes. Keep the current working files and database intact before the presentation.
