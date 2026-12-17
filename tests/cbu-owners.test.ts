import assert from "node:assert/strict";
import { test } from "node:test";
import { cbuOwners, isOwnedBy, ownerNames } from "../lib/cbu-owners.ts";

const JUAN = { id: "20123456786", display_name: "Juan Pérez" };
const FERRETERIA = { id: "30712345671", display_name: "Ferretería del Norte S.A." };

test("a CUIT has to match an owner exactly", () => {
  assert.equal(isOwnedBy([JUAN], "20123456786"), true);
  assert.equal(isOwnedBy([JUAN], "20-12345678-6"), true);
  assert.equal(isOwnedBy([JUAN], "27234567891"), false);
});

test("a DNI matches the middle digits of an owner's CUIT", () => {
  assert.equal(isOwnedBy([JUAN], "12345678"), true);
  assert.equal(isOwnedBy([JUAN], "12.345.678"), true);
  assert.equal(isOwnedBy([{ id: "20012345673" }], "1234567"), true);
  assert.equal(isOwnedBy([JUAN], "87654321"), false);
});

test("any owner of a joint account will do", () => {
  assert.equal(isOwnedBy([FERRETERIA, JUAN], "12345678"), true);
  assert.equal(isOwnedBy([FERRETERIA, JUAN], "30712345671"), true);
  assert.equal(isOwnedBy([FERRETERIA, JUAN], "27234567891"), false);
});

test("without owners there is nothing to compare, so it passes", () => {
  assert.equal(isOwnedBy([], "12345678"), true);
  assert.deepEqual(cbuOwners({ cbu: { identification: null } }), []);
  assert.deepEqual(cbuOwners({}), []);
});

test("owners without a valid CUIT never match", () => {
  assert.equal(isOwnedBy([{ id: null, display_name: "Sin CUIT" }], "12345678"), false);
});

test("owner names read naturally", () => {
  assert.equal(ownerNames([JUAN]), "Juan Pérez");
  assert.equal(ownerNames([FERRETERIA, JUAN]), "Ferretería del Norte S.A. y Juan Pérez");
  assert.equal(ownerNames([{ id: "20123456786" }]), null);
});
