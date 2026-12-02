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
  cityId: z.union([z.string().uuid(), z.literal("")]).optional(),
  deliveryFee: z.string().trim().regex(/^\d+(?:\.\d{1,3})?$/).optional().default("0").transform(Number).refine((value)=>Number.isFinite(value)&&value>=0)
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

export const productImageFileSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
  size: z.number().int().positive().max(5 * 1024 * 1024)
});
export const productImagePathsSchema = z.array(z.string().trim().min(1).max(500)).max(10);

const imageExtensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif"
} as const;

export function createProductImagePath(storeId: string, productId: string, fileId: string, mimeType: string): string {
  const uuid = z.string().uuid();
  if (!uuid.safeParse(storeId).success || !uuid.safeParse(productId).success || !uuid.safeParse(fileId).success) {
    throw new Error("Invalid image path identifiers.");
  }
  const parsed = productImageFileSchema.shape.mimeType.safeParse(mimeType);
  if (!parsed.success) throw new Error("Unsupported image format.");
  return storeId + "/" + productId + "/" + fileId + "." + imageExtensions[parsed.data];
}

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
