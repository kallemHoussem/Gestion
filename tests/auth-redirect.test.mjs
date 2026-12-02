import test from "node:test";
import assert from "node:assert/strict";
import { safeAuthRedirect } from "../src/lib/auth-redirect.mjs";

test("keeps a local route inside the selected locale", () => {
  assert.equal(safeAuthRedirect("/ar/orders", "ar"), "/ar/orders");
});

test("falls back for external and protocol-relative redirect targets", () => {
  assert.equal(safeAuthRedirect("https://evil.example", "ar"), "/ar");
  assert.equal(safeAuthRedirect("//evil.example", "ar"), "/ar");
});

test("rejects paths outside the selected locale and malformed locales", () => {
  assert.equal(safeAuthRedirect("/fr/admin", "ar"), "/ar");
  assert.equal(safeAuthRedirect("/arbitrary", "ar"), "/ar");
  assert.equal(safeAuthRedirect("/fr/admin", "xx"), "/ar");
});

