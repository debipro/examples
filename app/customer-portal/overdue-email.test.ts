import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate, overdueEmail } from "./overdue-email.ts";

const rejected = {
  amount: 25000,
  description: "Cuota de diciembre",
  response_message: "Fondos insuficientes",
  retryable: true,
  charge_date: "2026-12-01",
  customer: { name: "Ana Pérez" },
};

test("tells the customer what failed, why, and invites them to pay again", () => {
  const email = overdueEmail(rejected);

  assert.match(email.subject, /No pudimos cobrar tu pago de \$\s?25\.000,00/);
  assert.equal(email.greeting, "Hola, Ana:");
  assert.match(email.paragraphs[0], /Cuota de diciembre .*1 de diciembre de 2026/);
  assert.equal(email.paragraphs[1], "Motivo: Fondos insuficientes.");
  assert.equal(email.button, "Pagar ahora");
});

test("only links to the payment's state when it can't be retried", () => {
  const email = overdueEmail({ ...rejected, retryable: false });

  assert.equal(email.button, "Ver el pago");
});

test("still reads well without a name, description, reason or date", () => {
  const email = overdueEmail({
    ...rejected,
    description: null,
    response_message: null,
    charge_date: null,
    customer: null,
  });

  assert.equal(email.greeting, "Hola:");
  assert.match(email.paragraphs[0], /^No pudimos cobrar tu pago de \$\s?25\.000,00\.$/);
  assert.equal(email.paragraphs.length, 2);
});

test("dates don't move a day because of the time zone", () => {
  assert.equal(formatDate("2026-06-19"), "19 de junio de 2026");
});
