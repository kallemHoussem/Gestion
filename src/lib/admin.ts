import { z } from "zod";

export const roleStatusSchema = z.enum(["pending", "active", "suspended"]);
export const storeStatusSchema = z.enum(["pending", "active", "suspended"]);
export const productStatusSchema = z.enum(["draft", "published", "archived"]);

export function shortUserId(value: string): string {
  return value ? value.slice(0, 8) + "…" : "—";
}
