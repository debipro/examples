import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fillEnvTemplate, placeholderNames } from '../scripts/env-template.ts';

const template = [
  '# Secret key',
  'DEBI_SECRET_KEY=sk_test_xxx',
  'DEBI_WEBHOOK_SECRET=whsec_local_dev',
  '# APP_URL=https://checkout.example.com',
  '',
].join('\n');

test('replaces only the variables the example declares, keeping comments', () => {
  const filled = fillEnvTemplate(template, {
    DEBI_SECRET_KEY: 'sk_test_real',
    NEXT_PUBLIC_DEBI_PUBLIC_KEY: 'not-in-this-example',
  });

  assert.equal(
    filled,
    ['# Secret key', 'DEBI_SECRET_KEY=sk_test_real', 'DEBI_WEBHOOK_SECRET=whsec_local_dev', '# APP_URL=https://checkout.example.com', ''].join('\n'),
  );
});

test('leaves commented-out optional variables commented', () => {
  const filled = fillEnvTemplate(template, { APP_URL: 'https://shop.test' });

  assert.match(filled, /^# APP_URL=https:\/\/checkout\.example\.com$/m);
});

test('reports values that are still placeholders', () => {
  assert.deepEqual(
    placeholderNames({
      DEBI_SECRET_KEY: 'sk_test_xxx',
      NEXT_PUBLIC_DEBI_PUBLIC_KEY: 'pk_test_xxx',
      DEBI_WEBHOOK_SECRET: 'whsec_local_dev',
    }),
    ['DEBI_SECRET_KEY', 'NEXT_PUBLIC_DEBI_PUBLIC_KEY'],
  );
});
