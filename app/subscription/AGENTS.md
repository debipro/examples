# Agent notes: subscription

Read `README.md` first. When you adapt this flow, keep these rules:

- `DEBI_SECRET_KEY` is read only in the root `lib/debi.ts`, which only server code imports.
- Card and CBU data are tokenized in the browser by debi-js. The server receives
  only the token id.
- Plan amounts and intervals come from `plans.ts`, never from the request body.
- Retrying without `first_payment_in_binary_mode` is only safe on a 422 for that
  field: Debi didn't create the subscription. Don't widen the condition.
- Subscription state changes after signup (renewals, rejections, cancellations)
  only reach you by webhook. Keep `webhook.ts`; the shared `/api/webhooks`
  verifies `Debi-Signature` before calling it.
- `findShopSubscription` only returns subscriptions whose `metadata.plan_id` is
  one of `PLANS`, so the public status page can't show other subscriptions of
  the account. Keep that check, or look the subscription up through your own user.
- Check field names against the API reference before adding parameters:
  https://debi.pro/docs/api#tag/Subscriptions
- Keep the Spanish UI copy unless the user asks otherwise; code and comments stay in English.

Verify changes from the repo root with `npm test`, `npm run typecheck` and `npm run build`.
