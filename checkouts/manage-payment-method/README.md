# Manage payment method

A self-service page where a customer sees their subscriptions and saved
payment methods, and replaces their card or CBU. The new method becomes their
default and every subscription that still charges moves onto it. A second
button sends them to Debi's billing portal instead, if you'd rather not host
the form.

Typical trigger: a renewal was rejected because the card expired, and you email
the customer a link to fix it.

Built with Next.js (App Router). The UI is in Spanish (es-AR); the code and
docs are in English.

## When to use it

- Recover rejected renewals (expired, replaced or cancelled cards).
- Let members switch from card to CBU, or the other way round.
- Give customers a "billing" page without building a full account area.

## How it works

The app has no login. The customer arrives with a **signed, expiring link**
(`/manage/<token>`) that carries their Debi customer id. If your app already
has logins, drop the token and take the customer id from the signed-in user.

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Your server (Next.js)
    participant D as Debi API
    B->>S: GET /manage/<token>
    S->>S: verify the token's signature and expiry → customer id
    S->>D: GET /customers/{id}, /customers/{id}/payment_methods, /subscriptions?customer_id=
    B->>D: debi-js tokenizes the new card/CBU
    B->>S: POST /api/payment-method {token, payment method id}
    S->>D: POST /payment_methods/{id}/attach {set_default: true}
    S->>D: PUT /subscriptions/{id} {payment_method_id} for each active, paused or incomplete one
    Note over B,D: Or: POST /api/billing-portal → POST /billing_portal/sessions → redirect to Debi
    D-)S: webhooks payment_method.* and subscription.updated
```

## Run it locally

Requirements: Node.js 22.18 or later, a Debi account with sandbox keys
(`sk_test_…`, `pk_test_…`) from <https://debi.pro/dashboard/developers>, and a
sandbox customer with at least one subscription. The quickest way to get one
is to run [`subscription`](../subscription) or [`hosted-checkout`](../hosted-checkout) first.

```bash
npm install
cp .env.example .env.local   # fill in the Debi keys and a random MANAGE_LINK_SECRET
npm run dev                  # http://localhost:3000
npm run link -- CSxxxxxxxx   # prints http://localhost:3000/manage/<token>
```

To receive webhooks locally, install the [Debi CLI](https://github.com/debipro/cli)
and, in another terminal:

```bash
debi login   # once, with your sk_test_ key
debi events tail --forward-to http://localhost:3000/api/webhooks --webhook-secret whsec_local_dev
```

## Test it

1. Generate a link for your sandbox customer and open it. You see their
   subscriptions and payment methods, with the default one marked "Principal".
2. Enter a new card (sandbox card `4509 9535 6623 3704`) and click **Guardar
   medio de pago**. The page reloads with the new card as "Principal" and every
   subscription showing it.
3. Confirm in Debi: `debi get /v1/subscriptions -d customer_id=CS…`.
4. Click **Abrir el portal de Debi**. If the billing portal is enabled on your
   account you land there, and "volver" brings you back. If it isn't, the page
   shows a notice and the form still works.
5. Change one letter of the token in the URL: the page says the link expired.

```bash
npm test   # webhook signature, link tokens, labels
```

## Adapt it to your project

- **Logged-in users:** replace `customerIdFromToken` in
  `lib/customer-account.ts` with your session lookup, and keep the rule that the
  customer id never comes from the request body.
- **Sending the link:** call `createManageToken(customerId, secret)` from your
  backend, for example when a `payment.updated` webhook reports a rejected
  renewal, and email the URL. Links expire after 7 days by default.
- **Which subscriptions move:** `CHARGING_STATUSES` in `lib/customer-account.ts`.
- **Old payment methods:** they stay attached. Call
  `POST /payment_methods/{id}/detach` if you want only one on file.
- **Portal only:** if Debi's billing portal is enough, keep
  `app/api/billing-portal/route.ts` and remove the form.

## Going to production

- [ ] Live keys (`sk_live_…`, `pk_live_…`) in your host's environment variables.
- [ ] A long random `MANAGE_LINK_SECRET`. Rotating it invalidates every link already sent.
- [ ] `APP_URL` set to the public URL, so generated links and the portal's return URL are right.
- [ ] A webhook endpoint in Debi pointing to `https://<your-domain>/api/webhooks`,
      with its signing secret in `DEBI_WEBHOOK_SECRET`.
- [ ] The billing portal enabled on your Debi account, if you keep that button.

## Files

| File | What it does |
|---|---|
| `app/manage/[token]/page.tsx` | Subscriptions, payment methods, update form, portal button |
| `app/manage/[token]/update-payment-method.tsx` | debi-js form that posts the new method |
| `app/api/payment-method/route.ts` | Attaches the new method as default, updates subscriptions |
| `app/api/billing-portal/route.ts` | Opens Debi's billing portal |
| `app/api/webhooks/route.ts` | Verifies `Debi-Signature`, records payment-method events |
| `lib/customer-account.ts` | Token → customer, load account, replace payment method |
| `lib/manage-link.ts`, `scripts/create-manage-link.ts` | Signed link tokens and a CLI to print one |
| `lib/labels.ts` | "Visa •••• 4242" and status labels (pure, tested) |
