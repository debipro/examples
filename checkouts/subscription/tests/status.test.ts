import assert from "node:assert/strict";
import { test } from "node:test";
import { billingDayOfMonth, paymentOutcome, signupStatusFromSubscription } from "../lib/status.ts";

test("subscription statuses map to the signup states the page shows", () => {
  assert.equal(signupStatusFromSubscription("active"), "active");
  assert.equal(signupStatusFromSubscription("incomplete"), "incomplete");
  assert.equal(signupStatusFromSubscription("paused"), "paused");
  for (const status of ["cancelled", "finished", "incomplete_expired"]) {
    assert.equal(signupStatusFromSubscription(status), "ended", status);
  }
});

test("payment statuses collapse into approved, rejected or pending", () => {
  assert.equal(paymentOutcome("approved"), "approved");
  for (const status of ["rejected", "failed", "cancelled", "chargeback"]) {
    assert.equal(paymentOutcome(status), "rejected", status);
  }
  for (const status of ["pending_submission", "submitted", "will_retry", "requires_action"]) {
    assert.equal(paymentOutcome(status), "pending", status);
  }
});

test("the billing day is today's date in Buenos Aires, not in UTC", () => {
  // 02:00 UTC on the 10th is still 23:00 on the 9th in Buenos Aires (UTC-3).
  assert.equal(billingDayOfMonth(new Date("2026-12-10T02:00:00Z")), 9);
  assert.equal(billingDayOfMonth(new Date("2026-12-10T12:00:00Z")), 10);
});
