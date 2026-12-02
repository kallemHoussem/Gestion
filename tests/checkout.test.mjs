import test from "node:test";import assert from "node:assert/strict";import {checkoutAddressSchema,cartQuantitySchema,checkoutInputSchema} from "../src/lib/checkout.ts";
const address={fullName:"Amina Ben Salah",phone:"+216 22 123 456",addressLine:"12 Rue de la Republique",city:"Hammamet",region:"Nabeul",postalCode:"8050",countryCode:"TN"};
test("accepts complete Tunisian delivery address",()=>assert.equal(checkoutAddressSchema.safeParse(address).success,true));
test("rejects incomplete delivery address",()=>assert.equal(checkoutAddressSchema.safeParse({...address,phone:"x"}).success,false));
test("cart quantity is an integer from 1 to 99",()=>{assert.equal(cartQuantitySchema.safeParse(1).success,true);assert.equal(cartQuantitySchema.safeParse(100).success,false);assert.equal(cartQuantitySchema.safeParse(1.2).success,false);});
test("checkout requires valid store and idempotency UUIDs",()=>assert.equal(checkoutInputSchema.safeParse({storeId:"00000000-0000-4000-8000-000000000001",idempotencyKey:"00000000-0000-4000-8000-000000000002",address}).success,true));
