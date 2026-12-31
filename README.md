# Tabkha | طبخة

A bilingual Arabic-first cooking and wellness web application for Jordan and the Levant. Discover local recipes, cook step by step, plan meals, and keep a personal food and wellness diary.

## Features

- Recipe discovery, favorites, ratings, reviews, community discussions and step-by-step cooking mode.
- Optional onboarding preferences, dietary and allergy information, and adult BMI/maintenance-energy estimates.
- Free manual meal planning and a catalog sample; Plus weekly meal suggestions, portion review and meal-plan-to-diary handoff.
- Healthy Day: recipe, weighed ingredient and manual calorie logging, water, fasting, daily journal and weekly summary.
- Plus camera/upload-assisted meal logging: editable approximate food and weight suggestions, computed nutrition from the catalog and explicit save confirmation.
- Separate administrator interface for recipes, bilingual translation review, users, AI usage and aggregate engagement analytics.
- Stripe sandbox checkout and no-charge isolated demo trial. Actual Stripe-hosted checkout was verified with the 4242 card and a temporary sandbox (expires January 7, 2027); it is not a production payment system.

## Architecture

- Frontend: HTML, CSS, vanilla JavaScript, Arabic RTL / English LTR, Chart.js, Font Awesome.
- Backend: Laravel PHP REST API, Sanctum authentication, server-side validation and MySQL relationships/migrations.
- AI: Groq text and vision models, with server-side catalog/portion calculations, quota controls and review steps. Journal notes are encrypted; food photos are not stored by Tabkha.

## Local demo

Use the existing isolated demo database, `tabkha_demo_final`, with Wamp MySQL running. From the project root in Windows PowerShell:

```powershell
Set-Location backend
$env:DB_DATABASE = 'tabkha_demo_final'
$env:XDEBUG_MODE = 'off'
php -S 127.0.0.1:8096 -t ../frontend presentation-router.php
```

- Website: http://127.0.0.1:8096/
- User login: http://127.0.0.1:8096/login
- Admin login: http://127.0.0.1:8096/admin/login

See [the presentation handoff](backend/PRESENTATION.md) for demo setup, verification, backup/restore and the sandbox expiration and restart instructions. Never share `backend/.env` or production credentials. Tests run with an in-memory SQLite database, not the demo or original MySQL database.

The [legacy frontend-only preview](https://malakmsameh.github.io/Masterpiece/) does not represent the complete current locally running backend.
