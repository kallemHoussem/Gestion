import { z } from "zod";
export const checkoutAddressSchema=z.object({
 fullName:z.string().trim().min(2).max(120),phone:z.string().trim().regex(/^\+?[0-9][0-9 ()-]{6,22}$/),
 addressLine:z.string().trim().min(5).max(240),city:z.string().trim().min(2).max(120),
 region:z.string().trim().max(120).optional().default(""),postalCode:z.string().trim().max(20).optional().default(""),
 countryCode:z.string().trim().regex(/^[A-Z]{2}$/)
});
export const cartQuantitySchema=z.number().int().min(1).max(99);
export const checkoutInputSchema=z.object({storeId:z.string().uuid(),idempotencyKey:z.string().uuid(),address:checkoutAddressSchema,customerNote:z.string().trim().max(500).optional().default("")});
