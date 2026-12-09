/**
 * Writes `.env.local` in every example from one root `.env`.
 *
 *   cp .env.example .env    # fill in your sandbox keys once
 *   npm run setup-env       # add -- --force to overwrite existing .env.local files
 *
 * Each example keeps its own `.env.example` as the source of truth, so a single
 * example copied out of this repo still works with `cp .env.example .env.local`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { fillEnvTemplate, placeholderNames } from './env-template.ts';

const root = join(import.meta.dirname, '..');
const force = process.argv.includes('--force');
const rootEnvPath = join(root, '.env');

if (!existsSync(rootEnvPath)) {
  console.error('Missing .env at the repo root. Run `cp .env.example .env` and add your keys.');
  process.exit(1);
}

const values = parseEnv(readFileSync(rootEnvPath, 'utf8')) as Record<string, string>;
const placeholders = placeholderNames(values);
if (placeholders.length > 0) {
  console.warn(`Still placeholders in .env: ${placeholders.join(', ')}\n`);
}

const manifest = JSON.parse(readFileSync(join(root, 'examples.json'), 'utf8')) as {
  examples: { id: string; path: string }[];
};

for (const example of manifest.examples) {
  const target = join(root, example.path, '.env.local');
  if (existsSync(target) && !force) {
    console.log(`skip   ${example.path}/.env.local (exists, use --force to overwrite)`);
    continue;
  }
  const template = readFileSync(join(root, example.path, '.env.example'), 'utf8');
  writeFileSync(target, fillEnvTemplate(template, values), { mode: 0o600 });
  console.log(`wrote  ${example.path}/.env.local`);
}
