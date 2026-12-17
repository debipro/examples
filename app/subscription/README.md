# Subscription

A plans page with recurring billing: the customer picks a plan, enters their
data and a card or CBU on your page, and Debi charges them every month or year.
The status page follows the first payment until it settles, and the webhook
handler keeps access in your app in sync with every renewal.

Everything for this flow is in this folder; the shared API client and
webhook endpoint are described in the [root README](../../README.md). The UI
is in Spanish (es-AR); the code and docs are in English.

## When to use it

- SaaS plans, memberships, clubs, recurring donations with fixed amounts.
- You want the signup form on your own page, with your design.
- You want to know right away whether the first card payment went through.

For a free-amount donation or the least code, see
[`hosted-checkout`](../hosted-checkout). To let customers change their card
later, see [`customer-portal`](../customer-portal).

## How it works

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Your server (Next.js)
    participant D as Debi API
    B->>D: debi-js tokenizes card/CBU with the publishable key
    D-->>B: payment method token (PM...)
    B->>S: POST /subscription/api/subscriptions {planId, customer data, token id}
    S->>D: POST /customers
    S->>D: POST /payment_methods/{id}/attach {set_default: true}
    S->>D: POST /subscriptions (metadata.plan_id, first_payment_in_binary_mode for cards)
    D-->>S: subscription: active | incomplete
    S-->>B: subscription id → /subscription/subscriptions/SB...
    D-)S: webhooks subscription.* and payment.* (every renewal)
    S->>D: GET /subscriptions/{id}, GET /payments?subscription_id=… (latest payment)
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

## Try it

Run the app from the repo root (see the [root README](../../README.md)) and
open <http://localhost:3000/subscription>. Webhooks arrive at the shared
`/api/webhooks`, which calls `handleSubscriptionEvent` in `webhook.ts`.

## Test it

1. Open <http://localhost:3000/subscription>, pick **Profesional** and fill in a name, an
   email and a DNI (`30111222` works).
2. Pay with the sandbox card `4242 4242 4242 4242`, any future date, any CVV.
   `4000 0000 0000 0002` is rejected for insufficient funds. To pay with a
   CBU, pick CBU and type the alias `juan.perez` with the DNI `12345678`; with
   another DNI the form refuses the account and nothing is created.
3. You land on `/subscription/subscriptions/SB…`: "Tu suscripción está activa" and the next
   charge date. The last payment line shows the first charge.
4. Cancel it with `debi subscriptions cancel SB…` (the id is in the URL). The
   app logs `[subscription] subscription.cancelled SB… → cancelled` and
   `[access] …`; reload the page and it shows "Esta suscripción ya no está activa".

`npm test` at the repo root covers the status mapping and billing day
(`status.test.ts`), the CBU owner check and the webhook signature.

## Adapt it to your project

- **Plans:** `plans.ts`. Amounts and intervals are read on the server.
- **Billing day:** `billingDayOfMonth()` in `status.ts`. Return a fixed day
  (for example `1`) to bill everyone on the same date.
- **Free trial:** send `start_date` (a future `YYYY-MM-DD`) in
  `api/subscriptions/route.ts` and drop `first_payment_in_binary_mode`.
- **Fixed duration:** send `count` (for example `12` payments).
- **CBU owner check:** with identification, the CBU field also takes an alias
  and Debi looks up the account owners. `api/subscriptions/route.ts` reads
  them with the secret key and refuses a CBU that isn't in the name of the DNI
  or CUIT the customer typed (`/lib/cbu-owners.ts`). Drop the check if you
  accept third-party accounts.
- **Accounts:** this flow keeps no database and creates a Debi customer per
  signup. The subscription id travels in the URL and `metadata.plan_id` says
  which plan it is. If your users log in, store the Debi `customer_id` and
  `subscription_id` on the user, reuse them, and read the status page's
  subscription from the signed-in user instead of the URL.
- **Access control:** fill in `updateAccess` in `subscriptions.ts`, which the
  webhook calls on every change: grant access on `active`, revoke it when the
  subscription ends.

## Going to production

- [ ] Live keys (`sk_live_…`, `pk_live_…`) in your host's environment variables.
- [ ] CBU identification enabled on your live account (ask Debi support), or
      remove `identification` from `components/payment-method-form.tsx`.
- [ ] A webhook endpoint in Debi pointing to `https://<your-domain>/api/webhooks`,
      with its signing secret in `DEBI_WEBHOOK_SECRET`.
- [ ] Your users in your database, with an idempotent `updateAccess`.
- [ ] A way for customers to update a rejected card: see `customer-portal`.

## Files

Paths in this folder unless they start with `/`.

| File | What it does |
|---|---|
| `page.tsx`, `plans.ts` | Plan selection, plans and prices |
| `subscribe/[planId]/` | Signup page and form (debi-js) |
| `api/subscriptions/route.ts` | CBU owner check, customer, default payment method, subscription |
| `/lib/cbu-owners.ts` | Whether a DNI or CUIT owns the identified CBU (pure, tested) |
| `subscriptions/[id]/page.tsx`, `subscription-status.tsx` | Status page with polling |
| `api/subscriptions/[id]/route.ts` | Re-reads the subscription while the status page waits |
| `subscriptions.ts` | Reads this shop's subscriptions and their latest payment, access updates |
| `status.ts` | Status mapping and billing day (pure, tested) |
| `webhook.ts` | Finds the subscription of each event, re-reads it, updates access |
| `/app/api/webhooks/route.ts` | Shared endpoint: verifies `Debi-Signature`, calls `webhook.ts` |
| `/components/payment-method-form.tsx` | Mounts debi-js and tokenizes card/CBU |
