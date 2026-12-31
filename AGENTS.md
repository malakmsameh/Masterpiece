# Tabkha development guidelines

- Before writing new code, inspect existing pages, JavaScript, styles, Laravel routes, controllers, models, services, migrations, and tests for the same capability.
- Prefer reusing or extending existing components and APIs. Extract a shared helper only when there is a real shared responsibility. Remove superseded code rather than keeping duplicate implementations.
- Keep the code simple, readable and minimal without sacrificing validation, authorization, accessibility, bilingual RTL/LTR behavior, or tests.
- Test changes through the actual user flow in the isolated demo database. Do not reset, migrate or seed the original database without explicit authorization.
