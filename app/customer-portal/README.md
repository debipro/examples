# Customer portal

What happens after the sale, in three pages:

- **Portal de cliente** (`/customer-portal`): opens Debi's hosted customer portal, where the
  customer sees their payments, changes their card or CBU, updates their data
  and cancels subscriptions. If your account has no portal configuration yet,
  a button creates one.
- **Cambio de medio de pago** (`/customer-portal/manage`): your own page, reached with a signed
  link, to replace a card or CBU across every subscription.
- **Pagos en mora** (`/customer-portal/pagos-en-mora`): the email you send when a charge is
  rejected. Its button opens the payment's `hosted_payment_url`, Debi's page to
  pay it again.

To run without setup, the demo pages use the **first customer** in your
account and the **latest rejected payment**. In your app, the customer is the
signed-in user or comes from a signed link, and the payment comes from a
webhook.

Everything for this flow is in this folder; the shared API client and
webhook endpoint are described in the [root README](../../README.md). The UI
is in Spanish (es-AR); the code and docs are in English.

## When to use it

- Give customers a "billing" area without building one: open the portal.
- Recover rejected renewals (expired, replaced or cancelled cards): email the
  hosted payment page, or a signed link to your own page.
- Let members switch from card to CBU, or the other way round.

## How it works

### Customer portal

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Your server (Next.js)
    participant D as Debi API
    B->>S: GET /customer-portal
    S->>D: GET /customers?limit=1, GET /billing_portal/configurations?is_default=1
    opt the account has no portal configuration
        B->>S: POST /customer-portal/api/billing-portal/configuration
        S->>D: POST /billing_portal/configurations (the first one becomes the default)
    end
    B->>S: POST /customer-portal/api/billing-portal {signed token}
    S->>D: POST /billing_portal/sessions {customer_id, return_url}
    S-->>B: 303 to the portal, in a new tab
```

Debi doesn't let its pages load inside a frame, so the portal opens in a new
tab. When the billing portal isn't enabled for the account, every portal
endpoint answers 404 and the page says so.

### Your own page to change the payment method

The page has no login. The customer arrives with a **signed, expiring link**
(`/customer-portal/manage/<token>`) that carries their Debi customer id.
`/customer-portal/manage` signs one for a customer with an active subscription
(or the first customer) and redirects to it, so you can try it from the browser.

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Your server (Next.js)
    participant D as Debi API
    B->>S: GET /customer-portal/manage/<token>
    S->>S: verify the token's signature and expiry → customer id
    S->>D: GET /customers/{id}, /customers/{id}/payment_methods, /subscriptions?customer_id=
    B->>D: debi-js tokenizes the new card/CBU
    B->>S: POST /customer-portal/api/payment-method {token, payment method id}
    S->>D: POST /payment_methods/{id}/attach {set_default: true}
    S->>D: PUT /subscriptions/{id} {payment_method_id} for each active, paused or incomplete one
    D-)S: webhooks payment_method.* and subscription.updated
```

### Late payments

Every payment has a `hosted_payment_url`, always present. It shows what the
payment needs: pay again when it was rejected, finish it when it waits for the
customer, or its final state. When it belongs to a subscription, paying there
also moves the subscription to the new payment method. In production, react
to `payment.updated` with `status: rejected` and email that URL;
`overdue-email.ts` has the copy.

## Try it

Run the app from the repo root (see the [root README](../../README.md)) and
open <http://localhost:3000/customer-portal>. Your sandbox account needs at
least one customer: the quickest way to get one is to try
[`subscription`](../subscription) or [`hosted-checkout`](../hosted-checkout)
first. Webhooks arrive at the shared `/api/webhooks`, which calls
`handleCustomerPortalEvent` in `webhook.ts`.

## Test it

1. Open `/customer-portal`. You see the first customer of your account. Click **Abrir el
   portal de cliente**: the portal opens in a new tab, and "volver" brings you
   back. On an account without a configuration, click **Crear el portal de
   cliente** first.
2. Open `/customer-portal/manage`. You land on the signed page of a customer, with their
   subscriptions and payment methods.
3. Enter a new card (sandbox card `4242 4242 4242 4242`) and click **Guardar
   medio de pago**. The page reloads with the new card as "Principal" and every
   subscription showing it. A CBU or alias is saved only if the customer's DNI
   or CUIT owns the account: for a customer created with DNI `12345678`,
   `juan.perez` is saved and listed as "CBU … · Juan Pérez", and `maria.lopez`
   is refused.
4. Change one letter of the token in the URL: the page says the link expired.
5. Open `/customer-portal/pagos-en-mora`. You see the email for your latest rejected payment;
   **Pagar ahora** opens Debi's page to pay it again.

To sign a link for another customer, from the repo root:
`npm run manage-link -- CSxxxxxxxx`.

`npm test` at the repo root covers the portal steps, the overdue email, link
tokens and labels (the `*.test.ts` files here) and the webhook signature.

## Adapt it to your project

- **The customer:** `firstCustomer()` in `portal.ts` is only for the demo.
  Take the customer id from your session or from a signed link, never from the
  request body.
- **Portal features:** `createDefaultConfiguration()` turns everything on.
  Change it, or configure the portal once and delete that button.
- **Sending the link:** call `createManageToken(customerId, secret)` from your
  backend and email the URL. Links expire after 7 days by default.
- **Which subscriptions move:** `CHARGING_STATUSES` in `customer-account.ts`.
- **CBU owner check:** with identification, Debi looks up the owners of a new
  CBU or alias. `api/payment-method/route.ts` refuses it unless the customer's
  `identification_number` owns the account (`/lib/cbu-owners.ts`), and
  `labels.ts` shows the owners next to the CBU. Drop the check if you accept
  third-party accounts.
- **Old payment methods:** they stay attached. Call
  `POST /payment_methods/{id}/detach` if you want only one on file.
- **Portal only:** if Debi's portal is enough, keep `page.tsx` and
  `api/billing-portal/` and remove `manage/`.
- **Your copy of payment methods:** `webhook.ts` only logs payment-method
  events. If your app shows "Visa •••• 4242", refresh it there.

## Going to production

- [ ] Live keys (`sk_live_…`, `pk_live_…`) in your host's environment variables.
- [ ] Remove the demo shortcuts: `firstCustomer()`, `manage/page.tsx`, and
      the "latest rejected payment" lookup in `pagos-en-mora/page.tsx`.
- [ ] Links are signed with a key derived from `DEBI_SECRET_KEY`: rotating that key invalidates every link already sent.
- [ ] `APP_URL` set to the public URL, so generated links and the portal's return URL are right.
- [ ] A webhook endpoint in Debi pointing to `https://<your-domain>/api/webhooks`,
      with its signing secret in `DEBI_WEBHOOK_SECRET`.
- [ ] The billing portal enabled on your Debi account, if you use it.
- [ ] CBU identification enabled on your live account (ask Debi support), or
      remove `identification` from `components/payment-method-form.tsx`.

## Files

Paths in this folder unless they start with `/`.

| File | What it does |
|---|---|
| `page.tsx` | Customer portal: first customer, create the configuration, open the portal |
| `portal.ts` | First customer, default configuration, and which step to show (pure, tested) |
| `api/billing-portal/route.ts` | Opens a portal session for the customer in the signed token |
| `api/billing-portal/configuration/route.ts` | Creates the account's portal configuration once |
| `manage/page.tsx` | Demo: signs a link for a customer and opens it |
| `manage/[token]/page.tsx` | Subscriptions, payment methods, update form, portal button |
| `manage/[token]/update-payment-method.tsx` | debi-js form that posts the new method |
| `api/payment-method/route.ts` | Checks the CBU owner, attaches the new method as default, updates subscriptions |
| `/lib/cbu-owners.ts` | Whether a DNI or CUIT owns the identified CBU (pure, tested) |
| `customer-account.ts` | Token → customer, load account, replace payment method |
| `manage-link.ts`, `/scripts/create-manage-link.ts` | Signed link tokens and a CLI to print one |
| `labels.ts` | "Visa •••• 4242", CBU owners and status labels (pure, tested) |
| `pagos-en-mora/page.tsx` | Latest rejected payment and the email that points to its hosted page |
| `overdue-email.ts` | The email's copy (pure, tested) |
| `webhook.ts` | Logs payment-method events |
| `/app/api/webhooks/route.ts` | Shared endpoint: verifies `Debi-Signature`, calls `webhook.ts` |
