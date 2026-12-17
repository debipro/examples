import assert from "node:assert/strict";
import { test } from "node:test";
import { intervalLabel, paymentMethodLabel, subscriptionStatusLabel } from "./labels.ts";

test("cards show their brand and last four digits", () => {
  assert.equal(paymentMethodLabel({ type: "card", card: { name: "Visa", last_four_digits: "4242" } }), "Visa •••• 4242");
  assert.equal(paymentMethodLabel({ type: "card", card: { network: "mastercard", last_four_digits: "0004" } }), "Mastercard •••• 0004");
  assert.equal(paymentMethodLabel({ type: "card", card: null }), "Tarjeta");
});

test("CBUs show their bank when Debi knows it", () => {
  assert.equal(paymentMethodLabel({ type: "cbu", cbu: { bank: "Banco Nación", last_four_digits: "1234" } }), "CBU Banco Nación •••• 1234");
  assert.equal(paymentMethodLabel({ type: "cbu", cbu: { last_four_digits: "1234" } }), "CBU •••• 1234");
});

test("identified CBUs show their owners", () => {
  const owners = [{ id: "30712345671", display_name: "Ferretería del Norte S.A." }, { id: "20123456786", display_name: "Juan Pérez" }];
  assert.equal(
    paymentMethodLabel({ type: "cbu", cbu: { bank: "Banco Macro S.A.", last_four_digits: "0025", identification: { owners } } }),
    "CBU Banco Macro S.A. •••• 0025 · Ferretería del Norte S.A. y Juan Pérez",
  );
});

test("other types fall back to a readable name", () => {
  assert.equal(paymentMethodLabel({ type: "mercadopago" }), "Mercado Pago");
  assert.equal(paymentMethodLabel({ type: "cvu" }), "CVU");
});

test("intervals and statuses are translated, unknown values pass through", () => {
  assert.equal(intervalLabel("monthly"), "mes");
  assert.equal(subscriptionStatusLabel("incomplete"), "Pago pendiente");
  assert.equal(subscriptionStatusLabel("something_new"), "something_new");
});
