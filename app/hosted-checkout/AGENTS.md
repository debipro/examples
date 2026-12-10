# Agent notes: hosted-checkout

Read `README.md` first. When you adapt this flow, keep these rules:

- `DEBI_SECRET_KEY` is read only in the root `lib/debi.ts`, which only server code imports.
- Amounts, kinds and intervals come from `catalog.ts`, never from the form.
  The form only sends an item id.
- `success_url` is where the customer lands, not proof of payment. The order
  page and the webhook re-read the session with `GET /sessions/{id}`.
- `findShopSession` only returns sessions whose description matches a catalog
  item (sessions don't return `metadata`), so the public order page can't show
  other sessions of the account. Keep a check like it, or look the session up
  through your own order.
- The shared `/api/webhooks` verifies `Debi-Signature` before calling `webhook.ts`.
- To add a product, add an entry to `CATALOG`. To add a kind of checkout
  (installments, mandate), read the `POST /sessions` reference first:
  https://debi.pro/docs/api#tag/Sessions
- Keep the Spanish UI copy unless the user asks otherwise; code and comments stay in English.

Verify changes from the repo root with `npm test`, `npm run typecheck` and `npm run build`.
