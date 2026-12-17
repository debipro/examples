# Conventions for flows

Every flow in this repo follows these rules, so a developer or an agent who
has read one can read any other. Follow them when adding a flow.

## Layout

```
app/<flow-id>/
├── README.md          # fixed outline, see below; lists the flow's files
├── AGENTS.md          # rules an agent must keep when adapting this flow
├── page.tsx           # the flow's first screen, at /<flow-id>
├── <screen>/page.tsx  # other screens (result page, return_url…)
├── api/<name>/route.ts  # the flow's route handlers, at /<flow-id>/api/<name>
├── webhook.ts         # handle<Flow>Event(event), called by app/api/webhooks
├── <rules>.ts         # pure status rules, tested next to them (<rules>.test.ts)
└── <thing>.ts         # reads Debi resources and maps them for the page
```

`<flow-id>` is kebab-case and matches the `id` in `examples.json`. Shared
code lives in `lib/` (API client, webhook signature, debi-js loader, amount
format, CBU owner check) and `components/` (payment-method element). Nothing else is shared.

## Rules

- **One folder per flow.** A flow imports only from its own folder, `lib/` and
  `components/`, never from another flow, so it can be read on its own.
- **Few abstractions.** Route handlers read top to bottom: validate, call
  Debi, map the result. No service layers, no DI, no generic "payment
  provider" interfaces.
- **Server owns secrets and prices.** `DEBI_SECRET_KEY` only in `lib/debi.ts`;
  amounts only from server-side data.
- **No database.** Pages and webhooks read state back from Debi with the id
  Debi returns (`payment_id`, `session_id`, subscription id). Mark what the
  flow created with `metadata` (or match it against the catalog) so a public
  page can't show the rest of the account. The README says what the user's
  app should store instead.
- **Re-read, don't trust.** Return pages and webhooks fetch the resource from
  the API before acting.
- **Webhooks for async states.** A flow that creates payments or
  subscriptions has a `webhook.ts` and documents which events it handles.
- **Language.** UI copy in Spanish (es-AR). Code, comments, READMEs and
  `AGENTS.md` in English.
- **Dependencies.** Only `next`, `react`, `react-dom` and type packages. Adding
  one needs a reason in the flow's README.
- **Tests.** Pure logic (status rules, signatures, tokens) has `node --test`
  tests next to it. Pure modules import with relative `.ts` paths so Node can
  run them. Anything that needs Debi is covered by the README's "Test it"
  walkthrough against the sandbox.

## README outline

1. Title and one paragraph: what the user gets.
2. **When to use it**, with links to the alternatives.
3. **How it works**: a Mermaid sequence diagram and, if useful, a status table.
4. **Try it**: the URL in this app and any account requirement.
5. **Test it**: numbered sandbox walkthrough with expected results.
6. **Adapt it to your project**: where to change prices, what to store, rules, styling.
7. **Going to production**: checklist.
8. **Files**: table of the flow's files, in reading order.

## Adding a flow

1. Copy the closest flow folder and rename it.
2. Add it to `examples.json` (`id`, `path`, `url`, `summary`, `use_cases` in
   the words users actually type, `debi_api`, `webhooks`, `env`). The menu
   reads it.
3. Call its `webhook.ts` from `app/api/webhooks/route.ts`.
4. Add it to the table in the root `README.md` and to `llms.txt`.
5. Run `npm test`, `npm run typecheck` and `npm run build`, and walk through
   "Test it" with sandbox keys.
