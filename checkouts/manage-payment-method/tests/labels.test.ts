import assert from "node:assert/strict";
import { test } from "node:test";
import { intervalLabel, paymentMethodLabel, subscriptionStatusLabel } from "../lib/labels.ts";

test("cards show their brand and last four digits", () => {
  assert.equal(paymentMethodLabel({ type: "card", card: { name: "Visa", last_four_digits: "4242" } }), "Visa •••• 4242");
  assert.equal(paymentMethodLabel({ type: "card", card: { network: "mastercard", last_four_digits: "0004" } }), "Mastercard •••• 0004");
  assert.equal(paymentMethodLabel({ type: "card", card: null }), "Tarjeta");
});

test("CBUs show their bank when Debi knows it", () => {
  assert.equal(paymentMethodLabel({ type: "cbu", cbu: { bank: "Banco Nación", last_four_digits: "1234" } }), "CBU Banco Nación •••• 1234");
  assert.equal(paymentMethodLabel({ type: "cbu", cbu: { last_four_digits: "1234" } }), "CBU •••• 1234");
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
