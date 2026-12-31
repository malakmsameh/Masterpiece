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

Keep the existing `backend/.env` private. The working settings are `AI_PROVIDER=groq`, `GROQ_BASE_URL=https://api.groq.com/openai/v1`, `GROQ_MODEL=openai/gpt-oss-120b`, and an authorized `GROQ_API_KEY`. Photo recognition uses the same Groq key with a separate vision model, `GROQ_VISION_MODEL=qwen/qwen3.8-27b`, and a configurable daily Plus scan allowance. The text model is unchanged. The default connection and request timeouts are 5 and 24 seconds. Preserve the Windows native CA fallback in [AiCompletionService.php](app/Services/AiCompletionService.php). PHP uses the Windows certificate store when its configured cURL CA bundle is unreadable. TLS verification stays enabled.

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

## Integrated wellness walkthrough (Dec 31, 2026)

1. Register at `/login?mode=register`. Complete the four-step preferences wizard (all health details optional for balanced meal ideas). Check the free recipe sample; edit preferences later if needed.
2. Compare Free and Plus on `/subscribe`. Actual Stripe Sandbox Checkout is configured and was verified with the 4242 test card; the temporary sandbox expires January 7, 2027. Alternatively, on `/meal-planner` use the explicitly no-charge seven-day demo trial. No real payment occurs.
3. Generate a seven-day Plus preview, choose or swap dishes and save the draft. Click a date on the meal calendar to display that day's meals; click “I ate this” to confirm the portion in Healthy Day.
4. In Healthy Day, log a recipe, weighed ingredients, or manual calories; add water, start/end a fast, write an optional private check-in and switch Day/Week. A blank day is not zero intake or a failed goal.
5. With Plus, choose “Scan food photo,” take a picture or upload a food-only photo. Analyze sends the picture to Groq only after explicit action; Tabkha does not persist the image. The user corrects the rough ingredients and weights; Laravel calculates from catalog nutrition and saves only on confirmation.
6. Sign in at `/admin/login` and open `/admin/dashboard`. Compare the 7/30-day engagement report, feature usage, new members, repeat activity, and current Plus membership. Counts use UTC saved-record dates, not page views. Known synthetic community content is excluded. Demo values are labelled; no individual journal text or health details are returned by this report.

## Submission checkpoint

- Isolated schema: `tabkha_demo_final`, 20 bilingual published recipes; original database untouched. All 55 migrations applied, including optional manual-log macros and the private daily check-in table.
- Live browser verification: registration, bilingual onboarding, free sample, demo trial, live weekly suggestions, immediate save/calendar handoff, planned meal log, water, journal, weekly totals, live fasting state, Arabic/English photo scan, and admin analytics. Desktop camera tested with a simulated webcam; physical camera not tested.
- Tests: **85 passed (574 assertions)** when run in SQLite memory. Stripe payment-to-entitlement passed both mocked regression tests and real hosted sandbox checkout, verified webhook activation, portal access and cancellation/revocation. The temporary claimable sandbox expires January 7, 2027; keep keys private and use test mode only. See STRIPE-TEST.md for restart details.
- Generated recipe previews remain separate from saved recipes; photo portions are estimates. Ingredient purchase integration is intentionally deferred.
- Before final backup, preserve the private Laravel APP_KEY alongside the backup in a secure location because journal notes use application encryption. Never commit or share the key.

Run the regression suite in a separate PowerShell, from the repository root:

```powershell
Set-Location backend
$env:DB_CONNECTION = 'sqlite'
$env:DB_DATABASE = ':memory:'
$env:DB_URL = ''
$env:XDEBUG_MODE = 'off'
php artisan test --compact
```

Do not run the tests using the demo MySQL database; do not run migrate:fresh on the original database.


## Account security (December 31 update)
- The same authenticator-based two-step verification is available in the user and admin profile settings. Install Google Authenticator or any TOTP app, select manual setup/time-based, enter the displayed key, confirm the six-digit code, and keep the eight one-time recovery codes privately. Enrollment is optional; disabling requires reauthentication and a fresh code. The backend encrypts secrets and prevents repeated use of a code. This does not change existing accounts until they opt in.
- Google sign-in uses Google Identity Services and Laravel's existing user token flow. Existing accounts must prove their existing password (and two-factor code if enabled) before linking. Newly created Google accounts continue to registration preferences. Admins remain password + optional authenticator only.
- To enable Google sign-in, create a Web application OAuth client in https://console.cloud.google.com/auth/clients. Configure the app name/consent in Google Auth Platform and authorized JavaScript origins for your actual frontend: http://localhost, http://localhost:8096 and http://127.0.0.1:8096 (if accepted for loopback development); add the equivalent 5500 origin only if needed. No redirect URL or client secret is needed for the JavaScript callback. Put the public web client ID in the private backend/.env as GOOGLE_CLIENT_ID, clear config cache if applicable, and restart the demo. Do not change the OAuth app to production before configuring its actual domain/privacy policy. The button is disabled without credentials rather than simulating Google sign-in.
- Schema migration 2026_12_31_123600_add_account_security applied only to tabkha_demo_final. No original database changes. All prior backups predate this optional additional security feature; take a fresh private backup before submission. Real Google login needs the owner's client ID; mocked Google claims and locally signed JWT verification do not constitute a live Google-account test.
