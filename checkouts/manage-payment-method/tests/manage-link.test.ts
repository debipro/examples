import assert from "node:assert/strict";
import { test } from "node:test";
import { createManageToken, manageLinkSecret, readManageToken } from "../lib/manage-link.ts";

const SECRET = "test-secret";
const NOW = 1_765_000_000;

test("a fresh token resolves to its customer", () => {
  const token = createManageToken("CSabc123", SECRET, 3600, NOW);
  assert.equal(readManageToken(token, SECRET, NOW + 60), "CSabc123");
});

test("an expired token is rejected", () => {
  const token = createManageToken("CSabc123", SECRET, 3600, NOW);
  assert.equal(readManageToken(token, SECRET, NOW + 3601), null);
});

test("a token signed with another secret is rejected", () => {
  const token = createManageToken("CSabc123", "other-secret", 3600, NOW);
  assert.equal(readManageToken(token, SECRET, NOW), null);
});

test("swapping the customer id breaks the signature", () => {
  const token = createManageToken("CSabc123", SECRET, 3600, NOW);
  const [, signature] = token.split(".");
  const forgedPayload = Buffer.from(JSON.stringify({ customerId: "CSvictim", expiresAt: NOW + 3600 })).toString("base64url");
  assert.equal(readManageToken(`${forgedPayload}.${signature}`, SECRET, NOW), null);
});

test("the link secret is derived from the Debi secret key, without exposing it", () => {
  const secret = manageLinkSecret("sk_test_abc");
  assert.equal(secret, manageLinkSecret("sk_test_abc"));
  assert.notEqual(secret, "sk_test_abc");
  assert.ok(!secret.includes("sk_test_abc"));
});

test("a link signed for another Debi account is rejected", () => {
  const token = createManageToken("CSabc123", manageLinkSecret("sk_test_other"), 3600, NOW);
  assert.equal(readManageToken(token, manageLinkSecret("sk_test_abc"), NOW), null);
});

test("deriving the link secret without a Debi secret key fails loudly", () => {
  assert.throws(() => manageLinkSecret(""), /DEBI_SECRET_KEY/);
});

test("malformed tokens are rejected", () => {
  for (const token of ["", "abc", "a.b.c", "notbase64.sig"]) {
    assert.equal(readManageToken(token, SECRET, NOW), null, token);
  }
});
