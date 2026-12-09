# Agent notes: manage-payment-method

Read `README.md` first. When you adapt this example, keep these rules:

- The customer id always comes from a verified source: the signed link token
  (`lib/manage-link.ts`) or your app's session. Never accept a `customerId`
  from the request body or the query string; anyone could change it.
- `DEBI_SECRET_KEY` is read only in `lib/debi.ts`, which only server code imports.
- Card and CBU data are tokenized in the browser by debi-js. The server receives
  only the token id.
- Pages under `/manage/` carry the token in the URL: keep `referrer: "no-referrer"`
  and `noindex` in `app/layout.tsx`.
- Verify `Debi-Signature` on the raw body before parsing the webhook.
- Keep the Spanish UI copy unless the user asks otherwise; code and comments stay in English.

Verify changes with `npm test`, `npm run typecheck` and `npm run build`.
