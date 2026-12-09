# Subscription

A plans page with recurring billing: the customer picks a plan, enters their
data and a card or CBU on your page, and Debi charges them every month or year.
The status page follows the first payment until it settles, and webhooks keep
the subscription in sync afterwards.

Built with Next.js (App Router). The UI is in Spanish (es-AR); the code and
docs are in English.

## When to use it

- SaaS plans, memberships, clubs, recurring donations with fixed amounts.
- You want the signup form on your own page, with your design.
- You want to know right away whether the first card payment went through.

For a free-amount donation or the least code, see
[`hosted-checkout`](../hosted-checkout). To let customers change their card
later, see [`manage-payment-method`](../manage-payment-method).

## How it works

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Your server (Next.js)
    participant D as Debi API
    B->>D: debi-js tokenizes card/CBU with the publishable key
    D-->>B: payment method token (PM...)
    B->>S: POST /api/subscriptions {planId, customer data, token id}
    S->>D: POST /customers
    S->>D: POST /payment_methods/{id}/attach {set_default: true}
    S->>D: POST /subscriptions (first_payment_in_binary_mode for cards)
    D-->>S: subscription: active | incomplete
    S-->>B: signup id → /subscriptions/<id>
    D-)S: webhooks subscription.* and payment.* (every renewal)
    S->>D: GET /subscriptions/{id}, GET /payments/{id}
```

| Status shown | Debi subscription status | Meaning |
|---|---|---|
| Activa | `active` | Charging on schedule. The page shows the next charge date and the last payment. |
| No pudimos cobrar el primer pago | `incomplete` | The first card payment was rejected. The customer can try another method. |
| Pausada | `paused` | Not charging until resumed. |
| Ya no está activa | `cancelled`, `finished`, `incomplete_expired` | Ended. |

Cards use `first_payment_in_binary_mode`, so the first charge is approved or
rejected in the same request. With a CBU, the subscription starts `active` and
the first debit settles days later, by webhook.

Monthly plans are charged on the day of the month the customer signed up
(`day_of_month`, in Argentina's time zone). Yearly plans start right away.

## Run it locally

Requirements: Node.js 22.18 or later, a Debi account with sandbox keys
(`sk_test_…`, `pk_test_…`) from <https://debi.pro/dashboard/developers>.

```bash
npm install
cp .env.example .env.local   # fill in DEBI_SECRET_KEY and NEXT_PUBLIC_DEBI_PUBLIC_KEY
npm run dev                  # http://localhost:3000
```

To receive webhooks locally, install the [Debi CLI](https://github.com/debipro/cli)
and, in another terminal:

```bash
debi login   # once, with your sk_test_ key
debi events tail --forward-to http://localhost:3000/api/webhooks --webhook-secret whsec_local_dev
```

## Test it

1. Open <http://localhost:3000>, pick **Profesional** and fill in a name, an
   email and a DNI (`30111222` works).
2. Pay with the sandbox card `4509 9535 6623 3704`, any future date, any CVV.
3. You land on `/subscriptions/<id>`: "Tu suscripción está activa" and the next
   charge date. When the `payment.*` webhook arrives, the last payment line appears.
4. In another terminal, check the subscription in Debi (the customer id is in
   `.data/signups.json`): `debi get /v1/subscriptions -d customer_id=CS…`.
5. Cancel it with `debi subscriptions cancel SB…`: the forwarded
   `subscription.cancelled` event turns the page into "Esta suscripción ya no está activa".

```bash
npm test   # webhook signature, status mapping, billing day
```

## Adapt it to your project

- **Plans:** `lib/plans.ts`. Amounts and intervals are read on the server.
- **Billing day:** `billingDayOfMonth()` in `lib/status.ts`. Return a fixed day
  (for example `1`) to bill everyone on the same date.
- **Free trial:** send `start_date` (a future `YYYY-MM-DD`) in
  `app/api/subscriptions/route.ts` and drop `first_payment_in_binary_mode`.
- **Fixed duration:** send `count` (for example `12` payments).
- **Accounts:** this example creates a Debi customer per signup. If your users
  log in, store the Debi `customer_id` and `subscription_id` on the user and
  reuse them; replace `lib/store.ts` with your database.
- **Access control:** grant access on `active`, and revoke it from the
  webhook when the subscription ends.

## Going to production

- [ ] Live keys (`sk_live_…`, `pk_live_…`) in your host's environment variables.
- [ ] A webhook endpoint in Debi pointing to `https://<your-domain>/api/webhooks`,
      with its signing secret in `DEBI_WEBHOOK_SECRET`.
- [ ] A real database instead of `lib/store.ts`.
- [ ] A way for customers to update a rejected card: see `manage-payment-method`.

## Files

| File | What it does |
|---|---|
| `app/page.tsx` | Plan selection |
| `app/subscribe/[planId]/` | Signup page and form (debi-js) |
| `app/api/subscriptions/route.ts` | Customer, default payment method, subscription |
| `app/subscriptions/[id]/page.tsx`, `components/subscription-status.tsx` | Status page with polling |
| `app/api/webhooks/route.ts` | Verifies `Debi-Signature`, syncs subscriptions and payments |
| `lib/signups.ts` | Local record of each subscription and how it syncs from Debi |
| `lib/status.ts` | Status mapping and billing day (pure, tested) |
| `lib/plans.ts` | Plans and prices |
