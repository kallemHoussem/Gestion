import { z } from "zod";

const localizedName = z.string().trim().min(2).max(120);
const localizedDescription = z.string().trim().max(1000);

export const storeInputSchema = z.object({
  nameAr: localizedName,
  nameFr: localizedName,
  nameEn: localizedName,
  descriptionAr: localizedDescription,
  descriptionFr: localizedDescription,
  descriptionEn: localizedDescription,
  cityId: z.union([z.string().uuid(), z.literal("")]).optional()
});

export const productInputSchema = z.object({
  nameAr: localizedName,
  nameFr: localizedName,
  nameEn: localizedName,
  descriptionAr: localizedDescription,
  descriptionFr: localizedDescription,
  descriptionEn: localizedDescription,
  categoryId: z.string().uuid(),
  price: z.string().trim().regex(/^\d+(?:\.\d{1,3})?$/, "Enter a valid price with up to 3 decimals").transform(Number).refine(Number.isFinite).refine((value) => value >= 0),
  currencyCode: z.string().regex(/^[A-Z]{3}$/),
  inventoryQty: z.string().regex(/^\d+$/).transform(Number).refine(Number.isSafeInteger)
});

export function createSlug(value: string, maxLength = 100): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return slug || "store";
}

export function localizedFields(ar: string, fr: string, en: string) {
  return { ar: ar.trim(), fr: fr.trim(), en: en.trim() };
}
