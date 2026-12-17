# Agent guide: building with Debi from these examples

You're probably here because a developer asked you to build something like
"una landing de donaciones recurrentes con Debi". This repo is one Next.js app
with working reference flows, one folder per flow under `app/`. Read the
closest one instead of writing the integration from scratch.

## 1. Pick the flow

Read [`examples.json`](./examples.json) and match the request against
`use_cases` and `summary`. Rules of thumb:

| Request mentions | Start from |
|---|---|
| Least code, payment link, "no quiero armar el formulario", free-amount donation | `hosted-checkout` |
| One product or invoice on their own page, Mercado Pago, instant card answer | `one-time-payment` |
| Plans, memberships, monthly/yearly billing, recurring donations with fixed amounts | `subscription` |
| Customer portal, billing page, update card, expired card, rejected renewal, late-payment email | `customer-portal` |

Combine them when needed: a donations site is often `hosted-checkout` or
`subscription` for signup plus `customer-portal` for card updates and
rejected payments.

## 2. Read the flow, then adapt it

Everything a flow needs is in `app/<id>/`: its pages, its route handlers
(`app/<id>/api/…`), its rules and its webhook handler (`webhook.ts`). The
flow's `README.md` lists the files in reading order. The only shared code is:

- `lib/debi.ts`: server-side API client and response types.
- `lib/webhook-signature.ts`: `Debi-Signature` verification.
- `lib/cbu-owners.ts`: whether the customer's DNI or CUIT owns an identified CBU.
- `lib/debi-js.ts` and `components/payment-method-form.tsx`: the browser SDK
  that tokenizes cards and CBUs.
- `app/api/webhooks/route.ts`: the one webhook endpoint; it verifies the
  signature and calls each flow's `webhook.ts`.

Adapt to the user's project rather than copying this app:

- Next.js project: copy the shared files above and the flow's files, then
  change the URLs (`/one-time-payment/...`) to the user's routes.
- Another stack (Express, Laravel, plain PHP…): port the route handlers. They're
  plain `fetch` calls; the request bodies and the order of calls are what matter.
- Persistence: these flows keep no database and read state back from Debi.
  The user's app has one; each flow's `README.md` says what to store.

`components/example-shell.tsx` (the menu around the flows) and `examples.json`
are for browsing this repo. Don't copy them into the user's project.

## 3. Rules that apply to every Debi integration

- **Secret key (`sk_…`) only on the server.** Never in browser code, never with a
  `NEXT_PUBLIC_` prefix, never in a commit. The publishable key (`pk_…`) is safe
  in the browser.
- **Card and CBU data never touch the user's server.** Tokenize in the browser
  with debi-js (`https://js.debi.pro/v1/`) and send only the token id.
- **Amounts are decided on the server**, from the user's own catalog or database.
- **CBU owners are read on the server.** With identification the payment
  element takes a CBU or an alias, but the token leaves the owners out. Read
  them from `GET /payment_methods/{id}` with the secret key, and never echo
  them to a public form: anyone can type someone else's alias.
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

At the repo root: `npm test`, `npm run typecheck`, `npm run build`. Then
follow the flow README's "Test it" section with sandbox keys, and use
`debi events tail --forward-to http://localhost:3000/api/webhooks --webhook-secret <secret>`
to see webhooks arrive.

## 5. When the examples don't cover it

Use the API reference (<https://debi.pro/docs/api>) and keep the same structure:
a server-side call in a route handler, a webhook that re-reads the resource,
and status rules in a pure function with a test. Don't invent endpoints or
fields. If something isn't in the reference, ask the user.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
