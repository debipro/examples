import assert from "node:assert/strict";
import { test } from "node:test";
import { orderStatusFromSession, type SessionSnapshot } from "../lib/status.ts";

function session(kind: SessionSnapshot["kind"], resourceStatus: string | null, completed = true): SessionSnapshot {
  return {
    kind,
    completed_at: completed ? "2026-12-09T15:00:00-03:00" : null,
    resource: resourceStatus ? { status: resourceStatus } : null,
  };
}

test("a session nobody completed is still awaiting checkout", () => {
  assert.equal(orderStatusFromSession(session("payment", null, false)), "awaiting_checkout");
});

test("a completed session without a resource yet is processing", () => {
  assert.equal(orderStatusFromSession(session("payment", null)), "processing");
});

test("payment sessions follow the payment status", () => {
  assert.equal(orderStatusFromSession(session("payment", "approved")), "paid");
  assert.equal(orderStatusFromSession(session("payment", "submitted")), "processing");
  assert.equal(orderStatusFromSession(session("payment", "rejected")), "failed");
  assert.equal(orderStatusFromSession(session("payment", "refunded")), "refunded");
});

test("subscription sessions follow the subscription status", () => {
  assert.equal(orderStatusFromSession(session("subscription", "active")), "subscribed");
  assert.equal(orderStatusFromSession(session("subscription", "incomplete")), "processing");
  assert.equal(orderStatusFromSession(session("subscription", "cancelled")), "ended");
  assert.equal(orderStatusFromSession(session("subscription", "incomplete_expired")), "ended");
});
