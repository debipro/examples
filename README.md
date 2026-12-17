# Debi examples

Working reference flows that show how to integrate [Debi](https://debi.pro)
into landings, web apps and checkouts. It's one Next.js app: each flow lives
in its own folder under `app/`, and a menu lets you try them all.

The flows are written for people and for coding agents (Cursor, Claude Code,
Codex…) to read and adapt. If you're an agent, read [`AGENTS.md`](./AGENTS.md).

## The flows

| I want to… | Flow | Payment form |
|---|---|---|
| Charge with the least code: one-time, subscription or donation with a free amount | [`app/hosted-checkout`](./app/hosted-checkout) | Debi's hosted checkout |
| Sell one product on my own landing (card, CBU, Mercado Pago) | [`app/one-time-payment`](./app/one-time-payment) | Embedded (debi-js) |
| Offer plans billed monthly or yearly | [`app/subscription`](./app/subscription) | Embedded (debi-js) |
| Open Debi's customer portal, let customers replace a card, email a rejected payment | [`app/customer-portal`](./app/customer-portal) | Debi's customer portal and hosted payment page, or embedded (debi-js) |

The same list, machine-readable, is in [`examples.json`](./examples.json).

## Start

With the [Debi CLI](https://github.com/debipro/cli):

```bash
brew install debipro/tap/debi
debi login                              # your sandbox key, sk_test_...
debi skills install                     # teach your AI agent to build with Debi
debi examples init my-landing --publishable-key pk_test_...
```

`debi examples init` downloads this app and writes `.env` with your sandbox
keys. To build your own flow, ask your agent for what you need, for example
"una landing de donaciones mensuales con Debi". Full guide:
[Ejemplos y skills para agentes](https://debi.pro/docs/implementacion/cli/ejemplos-y-skills).

## Run it

```bash
git clone https://github.com/debipro/examples.git   # or: debi examples init
cd examples
npm install
cp .env.example .env   # add your sk_test_ and pk_test_ keys
npm run dev            # http://localhost:3000
```

Get sandbox keys at <https://debi.pro/dashboard/developers>. Sandbox keys
(`sk_test_…`) talk to `api.debi-test.pro`; nothing real is charged.

To receive webhooks on your machine, use the [Debi CLI](https://github.com/debipro/cli).
Every flow shares one endpoint:

```bash
brew install debipro/tap/debi
debi login
debi events tail --forward-to http://localhost:3000/api/webhooks --webhook-secret whsec_local_dev
```

## How the code is organized

```
app/<flow>/            # everything one flow needs: pages, api/ routes, rules, webhook.ts, README.md
app/api/webhooks/      # the one webhook endpoint; verifies the signature, calls each flow's webhook.ts
lib/debi.ts            # server-side API client (~150 lines of fetch) and response types
lib/webhook-signature.ts
lib/debi-js.ts         # browser SDK loader
components/payment-method-form.tsx   # card/CBU element, used by the embedded flows
components/example-shell.tsx         # the menu around the flows; not part of any integration
```

What every flow follows:

- **The secret key stays on the server.** Route handlers call the Debi API
  through `lib/debi.ts`. The browser only uses the publishable key, through
  [debi-js](https://js.debi.pro/playground/index.html), to tokenize cards and CBUs.
- **Prices live on the server.** The browser sends what was chosen, never how much it costs.
- **Debi is the source of truth.** The flows keep no database: return pages and
  webhooks read the payment, session or subscription back from the API. Your
  app has a database; each flow's README says what to store in it.
- **Webhooks for anything asynchronous**, verified with `Debi-Signature` and
  re-read from the API before acting.
- **Tests** (`npm test`) for the signature check and each flow's pure rules,
  and a "Test it" section in each flow's README for the sandbox walkthrough.
- **Spanish UI** (es-AR), English code and docs.

See [`docs/conventions.md`](./docs/conventions.md) for the rules every flow follows.

## Other resources

- API reference: <https://debi.pro/docs/api>
- Guides: <https://debi.pro/docs>
- Debi CLI: <https://github.com/debipro/cli>
- PHP SDK: <https://github.com/debipro/debi-php>

## License

MIT. See [`LICENSE`](./LICENSE).
