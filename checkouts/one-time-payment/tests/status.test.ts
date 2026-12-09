import assert from "node:assert/strict";
import { test } from "node:test";
import { orderStatusFromPayment, rejectionMessage } from "../lib/status.ts";

test("an approved payment pays the order", () => {
  assert.equal(orderStatusFromPayment("approved"), "paid");
});

test("final failures fail the order", () => {
  for (const status of ["rejected", "failed", "cancelled", "chargeback"]) {
    assert.equal(orderStatusFromPayment(status), "failed", status);
  }
});

test("refunds are reported as refunded", () => {
  assert.equal(orderStatusFromPayment("refunded"), "refunded");
  assert.equal(orderStatusFromPayment("partially_refunded"), "refunded");
});

test("in-flight statuses keep the order pending until a webhook settles it", () => {
  for (const status of ["pending_submission", "submitted", "will_retry", "requires_action", "incomplete"]) {
    assert.equal(orderStatusFromPayment(status), "pending", status);
  }
});

test("the rejection message includes the gateway's reason when there is one", () => {
  assert.equal(rejectionMessage("Fondos insuficientes"), "El pago fue rechazado: Fondos insuficientes");
  assert.match(rejectionMessage(null), /Probá con otro medio de pago/);
});
