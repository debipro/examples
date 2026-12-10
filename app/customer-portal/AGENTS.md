# Agent notes: customer-portal

Read `README.md` first. When you adapt this flow, keep these rules:

- The customer id always comes from a verified source: the signed link token
  (`manage-link.ts`) or your app's session. Never accept a `customerId`
  from the request body or the query string; anyone could change it.
- "First customer" (`firstCustomer()`, `manage/page.tsx`) and "latest
  rejected payment" are demo shortcuts. Don't carry them into the user's app.
- The email for a rejected payment links to the payment's `hosted_payment_url`.
  Don't build a retry page of your own for that.
- `DEBI_SECRET_KEY` is read only in the root `lib/debi.ts`, which only server code imports.
- Card and CBU data are tokenized in the browser by debi-js. The server receives
  only the token id.
- Pages under `/customer-portal/manage/` carry the token in the URL: keep
  `referrer: "no-referrer"` and `noindex` in the root `app/layout.tsx`.
- `webhook.ts` only logs payment-method events; the shared `/api/webhooks`
  verifies `Debi-Signature` before calling it.
- Keep the Spanish UI copy unless the user asks otherwise; code and comments stay in English.

Verify changes from the repo root with `npm test`, `npm run typecheck` and `npm run build`.
