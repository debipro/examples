# Agent guide: building with Debi from these examples

You're probably here because a developer asked you to build something like
"una landing de donaciones recurrentes con Debi". This repo has working
reference apps. Start from the closest one instead of writing the integration
from scratch.

## 1. Pick the example

Read [`examples.json`](./examples.json) and match the request against
`use_cases` and `summary`. Rules of thumb:

| Request mentions | Start from |
|---|---|
| Least code, payment link, "no quiero armar el formulario", free-amount donation | `hosted-checkout` |
| One product or invoice on their own page, Mercado Pago, instant card answer | `one-time-payment` |
| Plans, memberships, monthly/yearly billing, recurring donations with fixed amounts | `subscription` |
| Update card, expired card, rejected renewal, billing page | `manage-payment-method` |

Combine them when needed: a donations site is often `hosted-checkout` or
`subscription` for signup plus `manage-payment-method` for card updates.

## 2. Get the code into the user's project

- New project: copy the example folder (with the Debi CLI, once available:
  `debi examples init <id>`), then `npm install`.
- Existing Next.js project: copy `lib/debi.ts`, `lib/webhook-signature.ts`, the
  route handlers and the components you need. Keep the file boundaries.
- Another stack (Express, Laravel, plain PHP…): port the route handlers. They're
  plain `fetch` calls; the request bodies and the order of calls are what matter.

Then read the example's own `README.md` and `AGENTS.md`.

## 3. Rules that apply to every Debi integration

- **Secret key (`sk_…`) only on the server.** Never in browser code, never with a
  `NEXT_PUBLIC_` prefix, never in a commit. The publishable key (`pk_…`) is safe
  in the browser.
- **Card and CBU data never touch the user's server.** Tokenize in the browser
  with debi-js (`https://js.debi.pro/v1/`) and send only the token id.
- **Amounts are decided on the server**, from the user's own catalog or database.
- **A redirect back from Debi is not proof of payment.** Re-read the payment,
  session or subscription with the API, or wait for the webhook, before
  fulfilling an order.
- **Verify `Debi-Signature`** on the raw webhook body (HMAC-SHA256 of
  `${t}.${body}`, header `t=<unix>,v1=<hex>`, 5-minute tolerance). Use
  `lib/webhook-signature.ts`.
- **Webhooks can repeat and arrive out of order.** Treat them as "something
  changed": re-read the resource and update idempotently.
- **Start with sandbox keys** (`sk_test_`, `pk_test_`). Don't switch to live keys
  unless the user explicitly asks.

## 4. Verify

In the example folder: `npm test`, `npm run typecheck`, `npm run build`. Then
follow the README's "Test it" section with sandbox keys, and use
`debi events tail --forward-to http://localhost:3000/api/webhooks --webhook-secret <secret>`
to see webhooks arrive.

## 5. When the examples don't cover it

Use the API reference (<https://debi.pro/docs/api>) and keep the same structure:
a server-side call in a route handler, a webhook that re-reads the resource,
and status rules in a pure function with a test. Don't invent endpoints or
fields. If something isn't in the reference, ask the user.
