# LC Notes Vault launch checks

The site currently sells only the Physical Geography printed booklet for €25. Other Geography products, bundles, Business and Accounting remain visible as Coming Soon and cannot be purchased.

## Vercel Production environment variables

Required for checkout and order processing:

- `STRIPE_SECRET_KEY` — Live-mode Stripe secret key (`sk_live_...`). Never place this in the repository.
- `STRIPE_WEBHOOK_SECRET` — signing secret for the Live webhook pointing to `/api/webhook`.
- `SITE_URL` — canonical deployed site URL, including `https://`.

Required for order emails:

- `RESEND_API_KEY` — Resend API key.
- `RESEND_FROM_EMAIL` — sender address on a domain verified in Resend, e.g. `LC Notes Vault <orders@your-verified-domain.ie>`.
- `OWNER_NOTIFICATION_EMAIL` — email address that should receive new-order alerts. If omitted, the current code falls back to the configured legacy owner-email variables and then the project owner's default address.

Optional order-list endpoint:

- `ORDERS_API_KEY` — long random value of at least 32 characters. Keep private; send as `Authorization: Bearer ...` to `/api/orders`.

Set production variables in Vercel and redeploy after changing them. Do not commit any secret values.

## Post-deployment verification

Open `/api/health` on the deployed site. It checks the configured Stripe Price ID against Stripe using the production secret key and confirms that it is active, Live mode, EUR 25. It also reports whether the webhook and Resend configuration variables are present. It does not make a charge or send an email.

Then place a real low-value controlled order only when ready to accept the charge, verify the Stripe payment, webhook delivery, customer email, owner email, and delivery address. Refund the controlled order if appropriate. Do not use a real customer order as the first end-to-end test.
