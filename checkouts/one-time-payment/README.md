# One-time payment

A payment landing page: product, customer data, payment method, result. The
customer pays by card, CBU direct debit or Mercado Pago without leaving your
site (except for Mercado Pago's own checkout).

Built with Next.js (App Router). The UI is in Spanish (es-AR); the code and
docs are in English.

## When to use it

- You sell one thing (a course, a ticket, an invoice) and want the checkout on
  your own page, with your design.
- You want cards answered instantly (approved or rejected in the same request).
- You need CBU direct debit or Mercado Pago besides cards.

If you'd rather not build a payment form at all, use
[`hosted-checkout`](../hosted-checkout) instead.

## How it works

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Your server (Next.js)
    participant D as Debi API
    B->>D: debi-js tokenizes card/CBU with the publishable key
    D-->>B: payment method token (PM...)
    B->>S: POST /api/payments {customer data, token id}
    S->>D: POST /customers
    S->>D: POST /payments (binary_mode for cards, return_url)
    D-->>S: payment: approved | rejected | requires_action | pending
    S-->>B: order status, or a redirect URL
    Note over B,D: Mercado Pago and 3DS: the browser goes to next_action.redirect_to_url,<br/>then Debi sends it back to /orders/<id>
    D-)S: webhook payment.* (POST /api/webhooks)
    S->>D: GET /payments/{id} (the webhook is only a hint)
```

| Payment method | What happens | Final status arrives |
|---|---|---|
| Card | Charged with `binary_mode: true`. If no gateway can answer instantly, the server retries without it. | In the response (or by webhook when not in binary mode) |
| CBU | Direct debit, starts `pending_submission`. | By webhook, usually in 1–3 business days |
| Mercado Pago | `requires_action` with `next_action.redirect_to_url`. The customer pays on Mercado Pago and comes back to `return_url`. | Re-read on return, and by webhook |

## Run it locally

Requirements: Node.js 22.18 or later, a Debi account with sandbox keys
(`sk_test_…`, `pk_test_…`) from <https://debi.pro/dashboard/developers>.

```bash
npm install
cp .env.example .env.local   # fill in DEBI_SECRET_KEY and NEXT_PUBLIC_DEBI_PUBLIC_KEY
npm run dev                  # http://localhost:3000
```

To receive webhooks locally, install the [Debi CLI](https://github.com/debipro/cli)
and, in another terminal, forward your sandbox events to the app:

```bash
debi login   # once, with your sk_test_ key
debi events tail --forward-to http://localhost:3000/api/webhooks --webhook-secret whsec_local_dev
```

The `--webhook-secret` value must match `DEBI_WEBHOOK_SECRET` in `.env.local`.

## Test it

1. Open <http://localhost:3000>, fill in a name, an email and a DNI
   (`30111222` works).
2. **Card:** use the sandbox card `4509 9535 6623 3704`, any future date, any
   3-digit CVV. You should land on `/orders/<id>` with "¡Listo! Recibimos tu pago."
3. **CBU:** pick CBU in the payment element. The order stays "Estamos
   procesando tu pago" until a `payment.*` webhook settles it.
4. **Mercado Pago:** set `MERCADOPAGO_ENABLED = true` in `lib/product.ts`. Your sandbox
   account needs a Mercado Pago gateway connected with a *test seller* user,
   and you pay with a different *test buyer* user (see the guide
   "Pagos con redirección y `return_url`" in <https://debi.pro/docs>).
5. Check the CLI terminal: each event shows `forwarded to … (HTTP 200)`, and the
   app logs `[webhooks] payment.updated PY… order … → paid`.

Unit tests cover the webhook signature and the status mapping:

```bash
npm test
```

## Adapt it to your project

- **Price and product:** `lib/product.ts`. The server reads the amount from
  there; never accept an amount from the browser.
- **Orders:** `lib/store.ts` writes JSON files to `.data/`. Replace `orders` in
  `lib/orders.ts` with your database table; keep `syncOrderFromPayment` as the
  single place that turns a Debi payment into an order status.
- **Status rules:** `lib/status.ts`. Deliver the product only on `paid`.
- **Customer reuse:** this example creates a Debi customer per order. If your
  users have accounts, store the Debi `customer_id` on the user and reuse it.
- **Look and feel:** `app/globals.css`. The payment element takes
  `--color-primary`; see `components/payment-method-form.tsx` for the other
  appearance options.
- **Other frameworks:** the server logic lives in `app/api/payments/route.ts`
  and `lib/`. It's plain `fetch` against the Debi API and ports to Express,
  Laravel or anything else.

## Going to production

- [ ] Live keys (`sk_live_…`, `pk_live_…`) in your host's environment variables.
- [ ] A webhook endpoint in Debi pointing to `https://<your-domain>/api/webhooks`,
      with its signing secret in `DEBI_WEBHOOK_SECRET`.
- [ ] A real database instead of `lib/store.ts` (serverless hosts don't keep files).
- [ ] `APP_URL` set if the app runs behind a proxy, so return URLs are right.
- [ ] Fulfil orders from the webhook, not from the return page: the customer may close the tab.

## Files

| File | What it does |
|---|---|
| `app/page.tsx`, `app/checkout-form.tsx` | Landing and checkout form |
| `components/payment-method-form.tsx` | Mounts debi-js and tokenizes card/CBU |
| `app/api/payments/route.ts` | Creates customer and payment, binary-mode fallback |
| `app/orders/[id]/page.tsx` | Result page and Mercado Pago/3DS `return_url` |
| `app/api/webhooks/route.ts` | Verifies `Debi-Signature`, re-reads the payment |
| `lib/debi.ts` | Server-side Debi API client |
| `lib/debi-js.ts` | Browser SDK loader and types |
| `lib/orders.ts`, `lib/status.ts`, `lib/store.ts` | Orders, status mapping, JSON store |
