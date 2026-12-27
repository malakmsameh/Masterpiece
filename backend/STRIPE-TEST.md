# Tabkha Stripe sandbox

Open http://127.0.0.1:8096/pages/subscribe.html. The sandbox runs only on an isolated tabkha_demo_* database with loopback return URLs and test credentials. The USD 2.99 monthly and USD 24.99 yearly prices in config/tabkha_billing.php are demonstration prices. Both use the same Plus features. The local demo trial is separate.

1. In a Stripe Sandbox or test mode, obtain your test secret key. Add STRIPE_TEST_SECRET to the private backend/.env file (sk_test_ or an appropriately scoped rk_test_). Never share it in chat or commit it. The default return origin is http://127.0.0.1:8096; optionally change TABKHA_TEST_CHECKOUT_ORIGIN to your own loopback origin.
2. Sign in to the same sandbox with https://docs.stripe.com/stripe-cli and run:

    stripe listen --events checkout.session.completed,checkout.session.expired,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,invoice.paid,invoice.payment_failed --forward-to http://127.0.0.1:8096/api/test-billing/webhook

   Add the listener's whsec_ to private backend/.env as STRIPE_TEST_WEBHOOK_SECRET, then keep the listener running. If needed, clear cached Laravel config and restart only the demo process.
3. Enable the hosted cancellation/management portal in the same Stripe sandbox dashboard: https://docs.stripe.com/customer-management.
4. Sign in to a demo Tabkha account, open Plans, pick monthly or yearly and follow Stripe's test card instructions: https://docs.stripe.com/testing. Use 4242 4242 4242 4242, a future expiry and any 3-digit CVC; use test information only. Do not enter a real card.
5. Verify Plus activates on return. To resume after leaving the hosted page, revisit the same plan. A pending Checkout session normally expires after an hour. Signed webhooks reconcile renewals and cancellations. A return URL alone cannot activate Plus. The demo never collects card contents or accepts live Stripe keys.
