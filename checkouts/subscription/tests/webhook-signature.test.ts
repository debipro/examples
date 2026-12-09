import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { verifyDebiSignature } from "../lib/webhook-signature.ts";

const SECRET = "whsec_test";
const BODY = JSON.stringify({ id: "EVabc", type: "payment.updated", resource: "payment", resource_id: "PYabc" });
const NOW = 1_765_000_000;

function sign(body: string, secret: string, timestamp: number): string {
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},v1=${signature}`;
}

test("accepts a body signed with the endpoint secret", () => {
  assert.equal(verifyDebiSignature(BODY, sign(BODY, SECRET, NOW), SECRET, NOW), true);
});

test("accepts any matching signature while a secret is being rotated", () => {
  const header = `${sign(BODY, "whsec_old", NOW)}, ${sign(BODY, SECRET, NOW)}`;
  assert.equal(verifyDebiSignature(BODY, header, SECRET, NOW), true);
});

test("rejects a body that was changed after signing", () => {
  assert.equal(verifyDebiSignature(BODY.replace("PYabc", "PYxyz"), sign(BODY, SECRET, NOW), SECRET, NOW), false);
});

test("rejects a signature made with another secret", () => {
  assert.equal(verifyDebiSignature(BODY, sign(BODY, "whsec_other", NOW), SECRET, NOW), false);
});

test("rejects a signature older than five minutes", () => {
  assert.equal(verifyDebiSignature(BODY, sign(BODY, SECRET, NOW - 301), SECRET, NOW), false);
});

test("rejects a missing or malformed header", () => {
  assert.equal(verifyDebiSignature(BODY, null, SECRET, NOW), false);
  assert.equal(verifyDebiSignature(BODY, "garbage", SECRET, NOW), false);
  assert.equal(verifyDebiSignature(BODY, `t=${NOW}`, SECRET, NOW), false);
});
