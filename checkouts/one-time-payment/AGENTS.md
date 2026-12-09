# Agent notes: one-time-payment

Read `README.md` first. When you adapt this example, keep these rules:

- `DEBI_SECRET_KEY` is read only in `lib/debi.ts`, which only server code imports.
  Never import `lib/debi.ts` from a `"use client"` file and never prefix the
  secret with `NEXT_PUBLIC_`.
- Card and CBU data are tokenized in the browser by debi-js
  (`components/payment-method-form.tsx`). The server receives only the token id.
  Don't add inputs that send raw card numbers to your server.
- Amounts come from server-side data (`lib/product.ts`), never from the request body.
- The return page and the webhook re-read the payment with `GET /payments/{id}`.
  Don't trust `status` in the return URL or the webhook body to fulfil an order.
- Verify `Debi-Signature` on the raw body before parsing the webhook.
- Retrying without `binary_mode` is only safe on the 422 errors handled in
  `cannotUseBinaryMode`: on those Debi didn't create a payment. Don't widen it.
- Keep the Spanish UI copy unless the user asks otherwise; code and comments stay in English.

Verify changes with `npm test`, `npm run typecheck` and `npm run build`.
