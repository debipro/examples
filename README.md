# Debi examples

Working, self-contained apps that show how to integrate
[Debi](https://debi.pro) into landings, web apps and checkouts. Each example
runs on its own: clone, add your sandbox keys, `npm run dev`. Then use it as the
starting point for your own integration.

The examples are written for people and for coding agents (Cursor, Claude Code,
Codex…). If you're an agent, read [`AGENTS.md`](./AGENTS.md).

## Pick an example

| I want to… | Example | Payment form |
|---|---|---|
| Charge with the least code: one-time, subscription or donation with a free amount | [`checkouts/hosted-checkout`](./checkouts/hosted-checkout) | Debi's hosted checkout |
| Sell one product on my own landing (card, CBU, Mercado Pago) | [`checkouts/one-time-payment`](./checkouts/one-time-payment) | Embedded (debi-js) |
| Offer plans billed monthly or yearly | [`checkouts/subscription`](./checkouts/subscription) | Embedded (debi-js) |
| Let customers replace an expired card or switch to CBU | [`checkouts/manage-payment-method`](./checkouts/manage-payment-method) | Embedded (debi-js) or Debi's billing portal |

The same list, machine-readable, is in [`examples.json`](./examples.json).

## Quick start

```bash
git clone https://github.com/debipro/examples.git
cd examples/checkouts/one-time-payment
npm install
cp .env.example .env.local   # add your sk_test_ and pk_test_ keys
npm run dev
```

Get sandbox keys at <https://debi.pro/dashboard/developers>. Sandbox keys
(`sk_test_…`) talk to `api.debi-test.pro`; nothing real is charged.

Trying several examples? Fill in your keys once at the repo root and let the
script write every example's `.env.local`:

```bash
cp .env.example .env    # add your keys
npm run setup-env       # -- --force overwrites existing .env.local files
```

To receive webhooks on your machine, use the [Debi CLI](https://github.com/debipro/cli):

```bash
brew install debipro/tap/debi
debi login
debi events tail --forward-to http://localhost:3000/api/webhooks --webhook-secret whsec_local_dev
```

## What every example shares

- **Next.js (App Router) + TypeScript**, no UI framework and no extra
  dependencies beyond Next and React.
- **The secret key stays on the server.** Route handlers call the Debi API with
  a ~100-line `fetch` client (`lib/debi.ts`). The browser only uses the
  publishable key, through [debi-js](https://js.debi.pro/playground/index.html),
  to tokenize cards and CBUs.
- **Prices live on the server.** The browser sends what was chosen, never how much it costs.
- **Webhooks for anything asynchronous.** Each example has `/api/webhooks`,
  which verifies the `Debi-Signature` header and re-reads the resource from the
  API before changing state.
- **A JSON-file store** (`.data/`) so the example runs without a database.
  Replace it with yours.
- **Tests** (`npm test`) for the signature check and the status rules, and a
  "Test it" section in each README for the sandbox walkthrough.
- **Spanish UI** (es-AR), English code and docs.

Each example duplicates these small files on purpose: you can copy one folder
and understand it without reading the others. See
[`docs/conventions.md`](./docs/conventions.md) for the rules every example follows.

## Other resources

- API reference: <https://debi.pro/docs/api>
- Guides: <https://debi.pro/docs>
- Debi CLI: <https://github.com/debipro/cli>
- PHP SDK: <https://github.com/debipro/debi-php>

## License

MIT. See [`LICENSE`](./LICENSE).
