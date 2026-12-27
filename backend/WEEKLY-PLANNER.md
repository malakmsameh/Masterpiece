# Weekly meal planner

- Demo entry point: http://127.0.0.1:8096/pages/meal-planner.html
- Free: one successful AI preview per week, with one suggestion per day. Active Plus plans with the weekly-ai-meal-planner feature can offer up to three suggestions a day; the demo trial allows five successful AI previews per week.
- The one-time, seven-day Plus trial is restricted to the isolated tabkha_demo_* database. It costs zero and does not renew. No checkout, card collection, or paid billing is implemented. A real payment integration must provision subscriptions only after verifying server-side payment events.
- Apply previews to a new, editable draft; the existing Save button persists the plan. The model ranks current published recipe IDs; portions and nutrition come from the server. If the provider fails, deterministic catalog suggestions are labeled, and the AI entitlement is released.
- First signup offers skippable preferences. Weight goals and calorie targets require age 20 or older. With recorded food allergies, automatic planning is unavailable; use the manual planner. Do not present suggestions as a full daily diet, outcome promise, or medical recommendation.
- The targeted migration is 2026_12_27_090001_add_weekly_meal_planner.php. It was run against tabkha_demo_final; the original database and provider configuration were not changed.

## Regional menu and nutrition references
- The weekly service defaults to Jordanian and Levantine in the UI. The API validates that choice and uses regional catalog categories. "All cuisines" widens the selection explicitly; the service never silently drops a preference to fill the week.
- Preview alternatives are selected from the same eligible catalog. Changing a dish updates the planned-meal totals and ingredient checklist without another provider call. The checklist is preview-only and does not invent quantities; use the recipe details for measurements.
- [WHO healthy diet guidance](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) and [Jordan Ministry of Health National Nutrition Strategy](https://www.moh.gov.jo/ebv4.0/root_storage/en/eb_list_page/nutriotion_english_final.pdf) are general references, not endorsements of Tabkha. Do not reproduce plans, photos, or wording from commercial recipe publishers.
- [USDA FoodData Central](https://fdc.nal.usda.gov/) is a potential data source for a future ingredient audit. Record the source, food ID, preparation form and date of verification for every imported match. Current figures are derived from the existing catalog, not represented as audited against USDA. Arrange dietitian review before marketing a plan as reviewed or making dietary outcome claims.
