import test from "node:test";
import assert from "node:assert/strict";
import { productImageFileSchema, productImagePathsSchema, createProductImagePath } from "../src/lib/partner.ts";

test("accepts supported product image formats up to the storage limit", () => {
  assert.equal(productImageFileSchema.safeParse({ mimeType: "image/webp", size: 5 * 1024 * 1024 }).success, true);
  assert.equal(productImageFileSchema.safeParse({ mimeType: "image/avif", size: 1024 }).success, true);
});

test("rejects unsupported files and images larger than five megabytes", () => {
  assert.equal(productImageFileSchema.safeParse({ mimeType: "image/gif", size: 1024 }).success, false);
  assert.equal(productImageFileSchema.safeParse({ mimeType: "application/pdf", size: 1024 }).success, false);
  assert.equal(productImageFileSchema.safeParse({ mimeType: "image/png", size: 5 * 1024 * 1024 + 1 }).success, false);
});

test("product image paths are scoped to store and product identifiers", () => {
  const path = createProductImagePath(
    "a1000000-0000-4000-8000-000000000001",
    "a2000000-0000-4000-8000-000000000002",
    "a3000000-0000-4000-8000-000000000003",
    "image/jpeg"
  );
  assert.equal(path, "a1000000-0000-4000-8000-000000000001/a2000000-0000-4000-8000-000000000002/a3000000-0000-4000-8000-000000000003.jpg");
  assert.throws(() => createProductImagePath("not-a-uuid", "a2000000-0000-4000-8000-000000000002", "a3000000-0000-4000-8000-000000000003", "image/png"));
});

test("products may reference at most ten image paths", () => {
  assert.equal(productImagePathsSchema.safeParse(Array.from({ length: 10 }, (_, i) => `store/product/${i}.webp`)).success, true);
  assert.equal(productImagePathsSchema.safeParse(Array.from({ length: 11 }, (_, i) => `store/product/${i}.webp`)).success, false);
});
