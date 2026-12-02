"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLocale, type Locale } from "@/lib/marketplace";
import { roleStatusSchema, storeStatusSchema, productStatusSchema } from "@/lib/admin";

export type AdminActionState = { error?: string; success?: string };
const value = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const messages = {
  ar: { auth:"يلزم تسجيل الدخول.", forbidden:"ما عندكش صلاحية دخول للإدارة.", invalid:"المعلومات المدخلة غير صحيحة.", failed:"ما نجمتش نكمل العملية. عاود حاول.", saved:"تم تحديث الحالة بنجاح." },
  fr: { auth:"Connectez-vous pour continuer.", forbidden:"Accès administrateur requis.", invalid:"Les informations sont invalides.", failed:"Action impossible. Réessayez.", saved:"Statut mis à jour." },
  en: { auth:"Please sign in to continue.", forbidden:"Administrator access is required.", invalid:"The submitted values are invalid.", failed:"The action could not be completed. Try again.", saved:"Status updated." }
} satisfies Record<Locale, Record<string,string>>;

async function getAdminContext(locale: Locale) {
  const supabase = await createClient();
  if (!supabase) return { error: messages[locale].failed } as const;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: messages[locale].auth } as const;
  const { data: role, error } = await supabase.from("user_roles").select("status")
    .eq("user_id", user.id).eq("role_code", "super_admin").maybeSingle();
  if (error || role?.status !== "active") return { error: messages[locale].forbidden } as const;
  return { supabase } as const;
}
function localeFrom(formData: FormData): Locale | null {
  const locale = value(formData, "locale");
  return isLocale(locale) ? locale : null;
}
function refresh(locale: Locale) {
  revalidatePath(`/${locale}/admin`);
  revalidatePath(`/${locale}/partner`);
  revalidatePath(`/${locale}`);
}

export async function setRoleStatusAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const locale = localeFrom(formData);
  if (!locale) return { error: "Invalid locale." };
  const context = await getAdminContext(locale);
  if ("error" in context) return context;
  const userId = value(formData, "userId");
  const roleCode = value(formData, "roleCode");
  const status = roleStatusSchema.safeParse(value(formData, "status"));
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !["partner", "driver"].includes(roleCode) || !status.success) {
    return { error: messages[locale].invalid };
  }
  const { error } = await context.supabase.rpc("admin_set_role_status", {
    p_user_id: userId, p_role: roleCode, p_status: status.data
  });
  if (error) return { error: messages[locale].failed };
  refresh(locale);
  return { success: messages[locale].saved };
}

export async function setStoreStatusAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const locale = localeFrom(formData);
  if (!locale) return { error: "Invalid locale." };
  const context = await getAdminContext(locale);
  if ("error" in context) return context;
  const storeId = value(formData, "storeId");
  const status = storeStatusSchema.safeParse(value(formData, "status"));
  if (!/^[0-9a-f-]{36}$/i.test(storeId) || !status.success) return { error: messages[locale].invalid };
  const { error } = await context.supabase.rpc("admin_set_store_status", { p_store_id: storeId, p_status: status.data });
  if (error) return { error: messages[locale].failed };
  refresh(locale);
  return { success: messages[locale].saved };
}

export async function setProductStatusAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const locale = localeFrom(formData);
  if (!locale) return { error: "Invalid locale." };
  const context = await getAdminContext(locale);
  if ("error" in context) return context;
  const productId = value(formData, "productId");
  const status = productStatusSchema.safeParse(value(formData, "status"));
  if (!/^[0-9a-f-]{36}$/i.test(productId) || !status.success) return { error: messages[locale].invalid };
  const { data, error } = await context.supabase.from("products").update({ status: status.data })
    .eq("id", productId).select("id").maybeSingle();
  if (error || !data) return { error: messages[locale].failed };
  refresh(locale);
  return { success: messages[locale].saved };
}

export async function assignDriverAction(_previous:AdminActionState,formData:FormData):Promise<AdminActionState>{const locale=localeFrom(formData);if(!locale)return {error:"Invalid locale."};const context=await getAdminContext(locale);if("error" in context)return context;const orderId=value(formData,"orderId"),driverId=value(formData,"driverId");if(!/^[0-9a-f-]{36}$/i.test(orderId)||!/^[0-9a-f-]{36}$/i.test(driverId))return {error:messages[locale].invalid};const {error}=await context.supabase.rpc("admin_assign_driver",{p_order_id:orderId,p_driver_id:driverId});if(error)return {error:messages[locale].failed};refresh(locale);return {success:messages[locale].saved};}
