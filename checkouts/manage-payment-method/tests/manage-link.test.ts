import assert from "node:assert/strict";
import { test } from "node:test";
import { createManageToken, readManageToken } from "../lib/manage-link.ts";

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

test("malformed tokens are rejected", () => {
  for (const token of ["", "abc", "a.b.c", "notbase64.sig"]) {
    assert.equal(readManageToken(token, SECRET, NOW), null, token);
  }
});
