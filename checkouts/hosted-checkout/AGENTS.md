# Agent notes: hosted-checkout

Read `README.md` first. When you adapt this example, keep these rules:

- `DEBI_SECRET_KEY` is read only in `lib/debi.ts`, which only server code imports.
- Amounts, kinds and intervals come from `lib/catalog.ts`, never from the form.
  The form only sends an item id.
- `success_url` is where the customer lands, not proof of payment. The order
  page and the webhook re-read the session with `GET /sessions/{id}`.
- Verify `Debi-Signature` on the raw body before parsing the webhook.
- To add a product, add an entry to `CATALOG`. To add a kind of checkout
  (installments, mandate), read the `POST /sessions` reference first:
  https://debi.pro/docs/api#tag/Sessions
- Keep the Spanish UI copy unless the user asks otherwise; code and comments stay in English.

Verify changes with `npm test`, `npm run typecheck` and `npm run build`.
