# Hosted checkout

The fastest way to charge with Debi: your page has a "Comprar" button, your
server creates a [checkout session](https://debi.pro/docs/api#tag/Sessions),
and Debi's hosted checkout collects the customer's data and payment method,
shows the result and lets them retry. You never handle a payment form.

It covers three common cases with the same code: a one-time payment, a monthly
membership, and a monthly donation where the donor picks the amount.

Built with Next.js (App Router). The UI is in Spanish (es-AR); the code and
docs are in English.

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
    B->>S: POST /api/checkout {itemId} (plain HTML form)
    S->>D: POST /sessions {kind, amount, success_url, metadata}
    D-->>S: session {id, public_uri}
    S-->>B: 303 redirect to public_uri
    B->>D: customer fills in data and pays on Debi's checkout
    D-->>B: redirect to success_url?session_id=SS...
    B->>S: GET /orders/<id>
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

## Run it locally

Requirements: Node.js 22.18 or later, a Debi account with a sandbox secret key
(`sk_test_…`) from <https://debi.pro/dashboard/developers>. No publishable key
is needed: the checkout is Debi's.

```bash
npm install
cp .env.example .env.local   # fill in DEBI_SECRET_KEY
npm run dev                  # http://localhost:3000
```

To receive webhooks locally, install the [Debi CLI](https://github.com/debipro/cli)
and, in another terminal:

```bash
debi login   # once, with your sk_test_ key
debi events tail --forward-to http://localhost:3000/api/webhooks --webhook-secret whsec_local_dev
```

## Test it

1. Open <http://localhost:3000> and click **Comprar** on "Entrada al congreso".
2. On Debi's checkout, pay with the sandbox card `4509 9535 6623 3704`, any
   future date, any 3-digit CVV.
3. Debi sends you back to `/orders/<id>`, which shows "¡Listo! Recibimos tu pago."
4. Repeat with **Suscribirme** on "Donación mensual" and change the amount on
   the checkout. The order ends as "Tu suscripción está activa."
5. Open `.data/orders.json`: each order has the Debi `sessionId` and the
   `resourceId` of the payment or subscription it created.

```bash
npm test   # webhook signature and session → order status mapping
```

## Adapt it to your project

- **What you sell:** `lib/catalog.ts`. The server reads amounts from there.
- **Prefill the customer:** add `customer_name`, `customer_email` or
  `customer_id` to the `POST /sessions` body in `app/api/checkout/route.ts` if
  you already know who's paying.
- **Payment methods:** add `payment_method_types` (for example `["card"]`) to
  limit what the checkout offers. Without it, Debi offers everything enabled
  on your account.
- **Orders:** replace `lib/store.ts` with your database. Keep
  `syncOrderFromSession` as the one place that turns a session into an order status.
- **Branding:** the checkout uses the logo and colors from your Debi account settings.

## Going to production

- [ ] Live secret key (`sk_live_…`) in your host's environment variables.
- [ ] A webhook endpoint in Debi pointing to `https://<your-domain>/api/webhooks`,
      with its signing secret in `DEBI_WEBHOOK_SECRET`.
- [ ] A real database instead of `lib/store.ts`.
- [ ] `APP_URL` set if the app runs behind a proxy, so `success_url` is right.
- [ ] Fulfil from the webhook: the customer may never come back to `success_url`.

## Files

| File | What it does |
|---|---|
| `app/page.tsx` | Catalog with one HTML form per item |
| `app/api/checkout/route.ts` | Creates the order and the Debi session, redirects |
| `app/orders/[id]/page.tsx` | `success_url`: re-reads the session, shows the result |
| `app/api/webhooks/route.ts` | Verifies `Debi-Signature`, finds the session, re-syncs |
| `lib/orders.ts` | Order store, session sync, event → session lookup |
| `lib/status.ts` | Session → order status (pure, tested) |
| `lib/catalog.ts` | Items, prices and intervals |
