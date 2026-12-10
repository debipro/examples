# Hosted checkout

The fastest way to charge with Debi: your page has a "Comprar" button, your
server creates a [checkout session](https://debi.pro/docs/api#tag/Sessions),
and Debi's hosted checkout collects the customer's data and payment method,
shows the result and lets them retry. You never handle a payment form.

It covers three common cases with the same code: a one-time payment, a monthly
membership, and a monthly donation where the donor picks the amount.

Everything for this flow is in this folder; the shared API client and
webhook endpoint are described in the [root README](../../README.md). The UI
is in Spanish (es-AR); the code and docs are in English.

## When to use it

- You want to start charging today, with the least code.
- You don't need the payment form on your own page, or your site can't run
  JavaScript widgets (a plain HTML form is enough to reach the checkout).
- Donations with a free amount (`editable_amount`) or memberships.

If you want the form on your own page with your design, use
[`one-time-payment`](../one-time-payment) or [`subscription`](../subscription).

## How it works

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Your server (Next.js)
    participant D as Debi
    B->>S: POST /hosted-checkout/api/checkout {itemId} (plain HTML form)
    S->>D: POST /sessions {kind, amount, description, success_url}
    D-->>S: session {id, public_uri}
    S-->>B: 303 redirect to public_uri
    B->>D: customer fills in data and pays on Debi's checkout
    D-->>B: redirect to success_url?session_id=SS...
    B->>S: GET /hosted-checkout/order?session_id=SS...
    S->>D: GET /sessions/{id} (session.resource = payment or subscription)
    D-)S: webhooks checkout.session.*, payment.*, subscription.*
    S->>D: GET the session again (the webhook is only a hint)
```

Session `kind` decides what gets created:

| Catalog item | `kind` | Extra fields |
|---|---|---|
| Entrada al congreso | `payment` | — |
| Membresía mensual | `subscription` | `interval_unit: monthly` |
| Donación mensual | `subscription` | `interval_unit: monthly`, `editable_amount: true` |

## Try it

Run the app from the repo root (see the [root README](../../README.md)) and
open <http://localhost:3000/hosted-checkout>. This flow only needs the secret
key: the checkout is Debi's. Webhooks arrive at the shared `/api/webhooks`,
which calls `handleHostedCheckoutEvent` in `webhook.ts`.

## Test it

1. Open <http://localhost:3000/hosted-checkout> and click **Comprar** on "Entrada al congreso".
2. On Debi's checkout, pay with the sandbox card `4242 4242 4242 4242`, any
   future date, any 3-digit CVV. `4000 0000 0000 0002` is rejected for insufficient funds.
3. Debi sends you back to `/hosted-checkout/order?session_id=SS…`, which shows "¡Listo! Recibimos tu pago."
4. Repeat with **Suscribirme** on "Donación mensual" and change the amount on
   the checkout. The order ends as "Tu suscripción está activa."
5. With `debi events tail` running, the app logs `[hosted-checkout] … → paid`
   and `[fulfil] …` for each settled session.

`npm test` at the repo root covers the session → order status mapping
(`status.test.ts`) and the webhook signature.

## Adapt it to your project

- **What you sell:** `catalog.ts`. The server reads amounts from there.
- **Prefill the customer:** add `customer_name`, `customer_email` or
  `customer_id` to the `POST /sessions` body in `api/checkout/route.ts` if
  you already know who's paying.
- **Payment methods:** add `payment_method_types` (for example `["card"]`) to
  limit what the checkout offers. Without it, Debi offers everything enabled
  on your account.
- **Orders:** this flow keeps no database. The session id comes back in
  `success_url` and the item is matched by the session's description. In your
  app, create the order in your database first, pass its id in the
  session's `metadata`, and store the session id on it. Then fill in
  `fulfillOrder` in `orders.ts`, which the webhook calls once the session's
  payment or subscription succeeds.
- **Branding:** the checkout uses the logo and colors from your Debi account settings.

## Going to production

- [ ] Live secret key (`sk_live_…`) in your host's environment variables.
- [ ] A webhook endpoint in Debi pointing to `https://<your-domain>/api/webhooks`,
      with its signing secret in `DEBI_WEBHOOK_SECRET`.
- [ ] Your orders in your database, with an idempotent `fulfillOrder`.
- [ ] `APP_URL` set if the app runs behind a proxy, so `success_url` is right.
- [ ] Fulfil from the webhook: the customer may never come back to `success_url`.

## Files

Paths in this folder unless they start with `/`.

| File | What it does |
|---|---|
| `page.tsx` | Catalog with one HTML form per item |
| `catalog.ts` | Items, prices and intervals |
| `api/checkout/route.ts` | Creates the Debi session, redirects to it |
| `order/page.tsx`, `order-status.tsx` | `success_url`: re-reads the session, shows the result |
| `api/sessions/[id]/route.ts` | Re-reads the session while the order page waits |
| `orders.ts` | Reads this shop's sessions, event → session lookup, fulfilment |
| `status.ts` | Session → order status (pure, tested) |
| `webhook.ts` | Finds the session of each event, re-reads it and fulfils it |
| `/app/api/webhooks/route.ts` | Shared endpoint: verifies `Debi-Signature`, calls `webhook.ts` |
