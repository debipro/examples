# One-time payment

A payment landing page: product, customer data, payment method, result. The
customer pays by card, CBU direct debit or Mercado Pago without leaving your
site (except for Mercado Pago's own checkout).

Everything for this flow is in this folder; the shared API client and
webhook endpoint are described in the [root README](../../README.md). The UI
is in Spanish (es-AR); the code and docs are in English.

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
    B->>S: POST /one-time-payment/api/payments {customer data, token id}
    S->>D: POST /customers
    S->>D: POST /payments (binary_mode for cards, return_url)
    D-->>S: payment: approved | rejected | requires_action | pending
    S-->>B: payment id and status, or a redirect URL
    Note over B,D: Mercado Pago and 3DS: the browser goes to next_action.redirect_to_url,<br/>then Debi sends it back to /one-time-payment/payment?payment_id=<id>
    D-)S: webhook payment.* (POST /api/webhooks)
    S->>D: GET /payments/{id} (the webhook is only a hint)
```

| Payment method | What happens | Final status arrives |
|---|---|---|
| Card | Charged with `binary_mode: true`. If no gateway can answer instantly, the server retries without it. | In the response (or by webhook when not in binary mode) |
| CBU | Direct debit, starts `pending_submission`. | By webhook, usually in 1–3 business days |
| Mercado Pago | `requires_action` with `next_action.redirect_to_url`. The customer pays on Mercado Pago and comes back to `return_url`. | Re-read on return, and by webhook |

## Try it

Run the app from the repo root (see the [root README](../../README.md)) and
open <http://localhost:3000/one-time-payment>. Webhooks arrive at the shared
`/api/webhooks`, which calls `handleOneTimePaymentEvent` in `webhook.ts`.

## Test it

1. Open <http://localhost:3000/one-time-payment>, fill in a name, an email and a DNI
   (`30111222` works).
2. **Card:** use the sandbox card `4242 4242 4242 4242`, any future date, any
   3-digit CVV (`4000 0000 0000 0002` is rejected for insufficient funds). You should land on `/one-time-payment/payment?payment_id=PY…` with "¡Listo! Recibimos tu pago."
3. **CBU or alias:** pick CBU in the payment element and type the alias
   `juan.perez` with the DNI `12345678`. The page stays on "Estamos procesando
   tu pago" until a `payment.*` webhook settles it. With another DNI, for
   example `30111222`, the form answers "La cuenta no está a nombre del DNI o
   CUIT que ingresaste" and nothing is created.
4. **Mercado Pago:** click "Pagar con Mercado Pago". Your sandbox account needs a
   Mercado Pago gateway connected with a *test seller* user (without one, set
   `MERCADOPAGO_ENABLED = false` in `product.ts`), and you pay with a
   different *test buyer* user (see the guide
   "Pagos con redirección y `return_url`" in <https://debi.pro/docs>).
5. Check the CLI terminal: each event shows `forwarded to … (HTTP 200)`, and the
   app logs `[one-time-payment] payment.updated PY… → paid` and `[fulfil] …`.

`npm test` at the repo root covers the status mapping (`status.test.ts`), the
CBU owner check and the webhook signature.

## Adapt it to your project

- **Price and product:** `product.ts`. The server reads the amount from
  there; never accept an amount from the browser.
- **Orders:** this example keeps no database. The payment id travels in the
  URL and `metadata.product_id` says what was bought. In your app, create the
  order in your database first, put its id in `metadata` and store the
  payment id on it. Then fill in `fulfillOrder` in `orders.ts`, which the
  webhook calls once the payment is approved.
- **Status rules:** `status.ts`. Deliver the product only on `paid`.
- **CBU owner check:** with identification, the CBU field also takes an alias
  and Debi looks up the account owners. `api/payments/route.ts` reads them with
  the secret key and refuses a CBU that isn't in the name of the DNI or CUIT
  the customer typed (`/lib/cbu-owners.ts`). Drop the check if you accept
  third-party accounts.
- **Customer reuse:** this example creates a Debi customer per order. If your
  users have accounts, store the Debi `customer_id` on the user and reuse it.
- **Look and feel:** `app/globals.css` at the repo root. The payment element takes
  `--color-primary`; see `components/payment-method-form.tsx` for the other
  appearance options.
- **Other frameworks:** the server logic lives in `api/payments/route.ts`,
  `orders.ts` and the root `lib/debi.ts`. It's plain `fetch` against the Debi API and ports to Express,
  Laravel or anything else.

## Going to production

- [ ] Live keys (`sk_live_…`, `pk_live_…`) in your host's environment variables.
- [ ] CBU identification enabled on your live account (ask Debi support), or
      remove `identification` from `components/payment-method-form.tsx`.
- [ ] A webhook endpoint in Debi pointing to `https://<your-domain>/api/webhooks`,
      with its signing secret in `DEBI_WEBHOOK_SECRET`.
- [ ] Your orders in your database, with an idempotent `fulfillOrder`.
- [ ] `APP_URL` set if the app runs behind a proxy, so return URLs are right.
- [ ] Fulfil orders from the webhook, not from the return page: the customer may close the tab.

## Files

Paths in this folder unless they start with `/`.

| File | What it does |
|---|---|
| `page.tsx`, `checkout-form.tsx` | Landing and checkout form |
| `/components/payment-method-form.tsx` | Mounts debi-js and tokenizes card/CBU |
| `api/payments/route.ts` | Checks the CBU owner, creates customer and payment, binary-mode fallback |
| `/lib/cbu-owners.ts` | Whether a DNI or CUIT owns the identified CBU (pure, tested) |
| `payment/page.tsx`, `order-status.tsx` | Result page and Mercado Pago/3DS `return_url` |
| `api/payments/[id]/route.ts` | Re-reads the payment while the result page waits |
| `orders.ts` | Reads this shop's payments, builds what the page shows, fulfilment |
| `product.ts`, `status.ts` | What's sold, and how payment statuses map to order states |
| `webhook.ts` | Re-reads the payment from each event and fulfils it |
| `/app/api/webhooks/route.ts` | Shared endpoint: verifies `Debi-Signature`, calls `webhook.ts` |
| `/lib/debi.ts`, `/lib/debi-js.ts` | Server-side API client, browser SDK loader |
