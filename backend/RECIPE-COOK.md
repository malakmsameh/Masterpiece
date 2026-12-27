# Tabkha cooking mode

Entry point: open a published recipe and choose Start cooking. Demo example: http://127.0.0.1:8096/pages/recipe-detail.html?id=28.

The public GET /api/recipes/{id}/cook endpoint serves only published recipes in an approved locale. The optional portions query accepts increments of 0.25, between 0.25 and 100. It scales ingredient amounts without modifying recipes, temperature, timing, or quantities written inside instructions. If a localized unit is missing, a gram fallback is used only when there is a stored weight. No migration is needed.

Each step has an optional independent 1-second to 3-hour timer. Timers, progress and ingredient checks persist on reload in the current browser tab only, not across devices. The timer uses elapsed wall-clock time and shows an alert when the page is active; it is not an alarm after closing the tab. Audio is best-effort (dependent on browser permissions). Keep-screen-awake uses the browser Wake Lock feature when available. Original recipe content is used, not temporary changes from the recipe nutrition calculator.

Regression: run php artisan test --filter=RecipeCookTest against the configured SQLite in-memory test environment.
