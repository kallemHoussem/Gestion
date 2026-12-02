import test from "node:test";
import assert from "node:assert/strict";
import { roleStatusSchema, storeStatusSchema, productStatusSchema, shortUserId } from "../src/lib/admin.ts";

test("admin role moderation only accepts known workflow states", () => {
  for (const status of ["pending", "active", "suspended"]) assert.equal(roleStatusSchema.safeParse(status).success, true);
  for (const status of ["admin", "deleted", "ACTIVE", ""]) assert.equal(roleStatusSchema.safeParse(status).success, false);
});

test("store moderation only accepts supported store states", () => {
  for (const status of ["pending", "active", "suspended"]) assert.equal(storeStatusSchema.safeParse(status).success, true);
  for (const status of ["published", "deleted", ""]) assert.equal(storeStatusSchema.safeParse(status).success, false);
});

test("product moderation only accepts supported product states", () => {
  for (const status of ["draft", "published", "archived"]) assert.equal(productStatusSchema.safeParse(status).success, true);
  for (const status of ["active", "suspended", "deleted", ""]) assert.equal(productStatusSchema.safeParse(status).success, false);
});

test("admin list identifiers are safely shortened for display", () => {
  assert.equal(shortUserId("12345678-1234-1234-1234-123456789abc"), "12345678…");
  assert.equal(shortUserId(""), "—");
});
