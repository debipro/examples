# Conventions for examples

Every example in this repo follows these rules, so a developer or an agent who
has read one can read any other. Follow them when adding an example.

## Layout

```
<category>/<example-id>/
├── README.md          # fixed outline, see below
├── AGENTS.md          # rules an agent must keep when adapting this example
├── .env.example       # every variable, with where to get it
├── package.json       # next, react, react-dom; scripts: dev, build, start, typecheck, test
├── app/               # pages and route handlers (app/api/*)
├── components/        # client components, only when shared by two pages
├── lib/
│   ├── debi.ts              # server-side API client + the response types this example uses
│   ├── webhook-signature.ts # Debi-Signature verification
│   ├── store.ts             # JSON-file store, to be replaced by the user's database
│   └── status.ts            # pure status rules, tested
└── tests/             # node --test, pure modules only
```

`<example-id>` is kebab-case and matches the `id` in `examples.json`.

## Rules

- **Self-contained.** An example never imports from another example or from a
  shared package. Small duplicated files (`lib/debi.ts`, `lib/store.ts`,
  `lib/webhook-signature.ts`, `components/payment-method-form.tsx`) are
  intentional. Change them everywhere when you fix a bug in one.
- **Few abstractions.** Route handlers read top to bottom: validate, create the
  local record, call Debi, map the result. No service layers, no DI, no generic
  "payment provider" interfaces.
- **Server owns secrets and prices.** `DEBI_SECRET_KEY` only in `lib/debi.ts`;
  amounts only from server-side data.
- **Re-read, don't trust.** Return pages and webhooks fetch the resource from
  the API before changing local state.
- **Webhooks for async states.** Every example that creates payments or
  subscriptions has `/api/webhooks` and documents which events it handles.
- **Language.** UI copy in Spanish (es-AR). Code, comments, READMEs and
  `AGENTS.md` in English.
- **Dependencies.** Only `next`, `react`, `react-dom` and type packages. Adding
  one needs a reason in the example's README.
- **Tests.** Pure logic (status rules, signatures, tokens) has `node --test`
  tests. Anything that needs Debi is covered by the README's "Test it" walkthrough
  against the sandbox.

## README outline

1. Title and one paragraph: what the user gets.
2. **When to use it**, with links to the alternatives.
3. **How it works**: a Mermaid sequence diagram and, if useful, a status table.
4. **Run it locally**: requirements, install, env, dev server, CLI webhook forwarding.
5. **Test it**: numbered sandbox walkthrough with expected results, then `npm test`.
6. **Adapt it to your project**: where to change prices, storage, rules, styling.
7. **Going to production**: checklist.
8. **Files**: table of the files that matter.

## Adding an example

1. Copy the closest example and rename it.
2. Add it to `examples.json` (`id`, `path`, `summary`, `use_cases` in the words
   users actually type, `debi_api`, `webhooks`, `env`).
3. Add it to the table in the root `README.md` and to `llms.txt`.
4. Run `npm test`, `npm run typecheck` and `npm run build`, and walk through
   "Test it" with sandbox keys.

Don't add the same example in a second framework until the first one has been
used and reviewed. A port should follow the same README outline and keep the
same file responsibilities.
