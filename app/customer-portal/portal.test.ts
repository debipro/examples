import assert from "node:assert/strict";
import { test } from "node:test";
import { portalStep } from "./portal.ts";

const customer = { id: "CSabc", name: "Ana Pérez", email: "ana@example.com", default_payment_method_id: null };
const configuration = { id: "BCabc", active: true, is_default: true };

test("opens the portal when the account has a customer and a portal configuration", () => {
  assert.equal(portalStep({ portalEnabled: true, customer, configuration }), "open_portal");
});

test("offers to create the portal when the account has no configuration yet", () => {
  assert.equal(portalStep({ portalEnabled: true, customer, configuration: null }), "create_portal");
});

test("asks for a customer first when the account has none", () => {
  assert.equal(portalStep({ portalEnabled: true, customer: null, configuration }), "no_customer");
});

test("explains the portal is off before anything else", () => {
  assert.equal(portalStep({ portalEnabled: false, customer: null, configuration: null }), "portal_disabled");
});
