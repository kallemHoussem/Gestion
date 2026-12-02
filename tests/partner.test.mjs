import test from "node:test";
import assert from "node:assert/strict";
import { createSlug, storeInputSchema, productInputSchema } from "../src/lib/partner.ts";

test("creates stable URL slugs from English store names", () => {
  assert.equal(createSlug("Café & Co. Local Shop"), "cafe-co-local-shop");
  assert.equal(createSlug("A".repeat(120), 80).length, 80);
});

test("rejects store names missing one of the required locales", () => {
  const result = storeInputSchema.safeParse({
    nameAr: "متجر",
    nameFr: "Boutique",
    nameEn: "",
    descriptionAr: "",
    descriptionFr: "",
    descriptionEn: "",
    cityId: ""
  });
  assert.equal(result.success, false);
});

test("accepts a complete multilingual store profile", () => {
  const result = storeInputSchema.safeParse({
    nameAr: "متجر النور",
    nameFr: "Boutique Nour",
    nameEn: "Nour Store",
    descriptionAr: "",
    descriptionFr: "",
    descriptionEn: "",
    cityId: ""
  });
  assert.equal(result.success, true);
});

test("rejects products with negative prices or more than three decimals", () => {
  const base = {
    nameAr: "منتج",
    nameFr: "Produit",
    nameEn: "Product",
    descriptionAr: "",
    descriptionFr: "",
    descriptionEn: "",
    categoryId: "b1000000-0000-4000-8000-000000000001",
    price: "-1",
    currencyCode: "TND",
    inventoryQty: "5"
  };
  assert.equal(productInputSchema.safeParse(base).success, false);
  assert.equal(productInputSchema.safeParse({ ...base, price: "1.2345" }).success, false);
});

test("accepts a valid TND product with whole-number inventory", () => {
  const result = productInputSchema.safeParse({
    nameAr: "منتج",
    nameFr: "Produit",
    nameEn: "Product",
    descriptionAr: "",
    descriptionFr: "",
    descriptionEn: "",
    categoryId: "b1000000-0000-4000-8000-000000000001",
    price: "12.500",
    currencyCode: "TND",
    inventoryQty: "8"
  });
  assert.equal(result.success, true);
});

test("store delivery fee is nonnegative and limited to three decimals", () => {
  const base = { nameAr:"متجر", nameFr:"Boutique", nameEn:"Store", descriptionAr:"", descriptionFr:"", descriptionEn:"", cityId:"" };
  assert.equal(storeInputSchema.safeParse({ ...base, deliveryFee:"5.500" }).data?.deliveryFee, 5.5);
  assert.equal(storeInputSchema.safeParse({ ...base, deliveryFee:"-1" }).success, false);
  assert.equal(storeInputSchema.safeParse({ ...base, deliveryFee:"1.2345" }).success, false);
});
