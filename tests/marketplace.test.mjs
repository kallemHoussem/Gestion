import test from "node:test";
import assert from "node:assert/strict";
import { formatMoney, isLocale } from "../src/lib/marketplace.ts";

test("accepts only the supported locales", () => {
  assert.equal(isLocale("ar"), true);
  assert.equal(isLocale("fr"), true);
  assert.equal(isLocale("en"), true);
  assert.equal(isLocale("de"), false);
});

test("formats TND with three fractional digits", () => {
  const formatted = formatMoney(12.5, "TND", "fr");
  assert.match(formatted, /12[,.]500/);
});

test("rejects non-finite amounts", () => {
  assert.throws(() => formatMoney(Number.NaN, "TND", "ar"), /finite/);
});

test("rejects malformed currency codes", () => {
  assert.throws(() => formatMoney(10, "dinar", "en"), /ISO 4217/);
});
