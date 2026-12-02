"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLocale, type Locale } from "@/lib/marketplace";
import { createSlug, localizedFields, productInputSchema, storeInputSchema } from "@/lib/partner";

export type PartnerActionState = { error?: string; success?: string };
const value = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const messages = {
  ar: { auth:"يلزمك تدخل لحسابك قبل.", partner:"طلب الشراكة مازال ما تقبلش. استنّى موافقة الإدارة.", storeExists:"عندك متجر مسجّل بالفعل.", storeSaved:"تسجّل المتجر بنجاح. يستنّى موافقة الإدارة قبل نشر المنتجات.", productSaved:"تحفظ المنتج بنجاح.", invalid:"راجع المعلومات المدخلة وحاول مرة أخرى.", failed:"صار مشكل. تأكد من المعلومات وحاول مجدداً.", storeRequired:"يلزم متجر مفعّل قبل إضافة المنتجات.", currency:"العملة المختارة غير متاحة." },
  fr: { auth:"Connectez-vous avant de continuer.", partner:"Votre demande partenaire est en attente d'approbation.", storeExists:"Vous avez déjà une boutique enregistrée.", storeSaved:"Boutique enregistrée. Elle doit être approuvée avant de publier des produits.", productSaved:"Produit enregistré.", invalid:"Vérifiez les informations saisies.", failed:"Une erreur est survenue. Réessayez.", storeRequired:"Une boutique active est nécessaire pour gérer les produits.", currency:"La devise sélectionnée n'est pas disponible." },
  en: { auth:"Please sign in before continuing.", partner:"Your partner request is awaiting approval.", storeExists:"You already have a registered store.", storeSaved:"Store submitted. It must be approved before products can be listed.", productSaved:"Product saved.", invalid:"Please review the information and try again.", failed:"Something went wrong. Please try again.", storeRequired:"An active store is required to manage products.", currency:"The selected currency is unavailable." }
} satisfies Record<Locale, Record<string,string>>;

async function getPartnerContext(locale: Locale) {
  const supabase = await createClient();
  if (!supabase) return { error: messages[locale].failed } as const;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: messages[locale].auth } as const;
  const { data: role } = await supabase.from("user_roles").select("status")
    .eq("user_id", user.id).eq("role_code", "partner").maybeSingle();
  if (role?.status !== "active") return { error: messages[locale].partner } as const;
  return { supabase, user } as const;
}
function getLocale(formData: FormData): Locale | null {
  const locale = value(formData, "locale");
  return isLocale(locale) ? locale : null;
}

export async function requestPartnerAction(_previous: PartnerActionState, formData: FormData): Promise<PartnerActionState> {
  const locale = getLocale(formData);
  if (!locale) return { error: "Invalid locale." };
  const supabase = await createClient();
  if (!supabase) return { error: messages[locale].failed };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: messages[locale].auth };
  const { error } = await supabase.rpc("request_role", { p_role: "partner" });
  if (error) return { error: messages[locale].failed };
  revalidatePath(`/${locale}/partner`);
  return { success: messages[locale].partner };
}

export async function createStoreAction(_previous: PartnerActionState, formData: FormData): Promise<PartnerActionState> {
  const locale = getLocale(formData);
  if (!locale) return { error: "Invalid locale." };
  const context = await getPartnerContext(locale);
  if ("error" in context) return context;
  const { supabase, user } = context;
  const { data: existing, error: existingError } = await supabase.from("stores")
    .select("id").eq("owner_id", user.id).limit(1).maybeSingle();
  if (existingError) return { error: messages[locale].failed };
  if (existing) return { error: messages[locale].storeExists };
  const parsed = storeInputSchema.safeParse({
    nameAr:value(formData,"nameAr"), nameFr:value(formData,"nameFr"), nameEn:value(formData,"nameEn"),
    descriptionAr:value(formData,"descriptionAr"), descriptionFr:value(formData,"descriptionFr"),
    descriptionEn:value(formData,"descriptionEn"), cityId:value(formData,"cityId"), deliveryFee:value(formData,"deliveryFee")||"0"
  });
  if (!parsed.success) return { error: messages[locale].invalid };
  const { error } = await supabase.from("stores").insert({
    owner_id:user.id, city_id:parsed.data.cityId || null, slug:createSlug(parsed.data.nameEn,80),
    name_i18n:localizedFields(parsed.data.nameAr,parsed.data.nameFr,parsed.data.nameEn),
    description_i18n:localizedFields(parsed.data.descriptionAr,parsed.data.descriptionFr,parsed.data.descriptionEn),
    delivery_fee:parsed.data.deliveryFee
  });
  if (error) return { error: messages[locale].failed };
  revalidatePath(`/${locale}/partner`);
  return { success: messages[locale].storeSaved };
}

export async function updateStoreAction(_previous: PartnerActionState, formData: FormData): Promise<PartnerActionState> {
  const locale = getLocale(formData);
  if (!locale) return { error: "Invalid locale." };
  const context = await getPartnerContext(locale);
  if ("error" in context) return context;
  const { supabase, user } = context;
  const storeId = value(formData,"storeId");
  if (!storeId) return { error: messages[locale].invalid };
  const parsed = storeInputSchema.safeParse({
    nameAr:value(formData,"nameAr"), nameFr:value(formData,"nameFr"), nameEn:value(formData,"nameEn"),
    descriptionAr:value(formData,"descriptionAr"), descriptionFr:value(formData,"descriptionFr"),
    descriptionEn:value(formData,"descriptionEn"), cityId:"", deliveryFee:value(formData,"deliveryFee")||"0"
  });
  if (!parsed.success) return { error: messages[locale].invalid };
  const { data, error } = await supabase.from("stores").update({
    name_i18n:localizedFields(parsed.data.nameAr,parsed.data.nameFr,parsed.data.nameEn),
    description_i18n:localizedFields(parsed.data.descriptionAr,parsed.data.descriptionFr,parsed.data.descriptionEn),
    delivery_fee:parsed.data.deliveryFee
  }).eq("id",storeId).eq("owner_id",user.id).select("id").maybeSingle();
  if (error || !data) return { error: messages[locale].failed };
  revalidatePath(`/${locale}/partner`);
  revalidatePath(`/${locale}`);
  return { success: locale==="ar"?"تحدّثت بيانات المتجر بنجاح.":locale==="fr"?"Informations de la boutique mises à jour.":"Store details updated." };
}

export async function saveProductAction(_previous: PartnerActionState, formData: FormData): Promise<PartnerActionState> {
  const locale = getLocale(formData);
  if (!locale) return { error: "Invalid locale." };
  const context = await getPartnerContext(locale);
  if ("error" in context) return context;
  const { supabase, user } = context;
  const { data: store, error: storeError } = await supabase.from("stores").select("id,status")
    .eq("owner_id",user.id).eq("status","active").limit(1).maybeSingle();
  if (storeError || !store) return { error: messages[locale].storeRequired };
  const parsed = productInputSchema.safeParse({
    nameAr:value(formData,"nameAr"), nameFr:value(formData,"nameFr"), nameEn:value(formData,"nameEn"),
    descriptionAr:value(formData,"descriptionAr"), descriptionFr:value(formData,"descriptionFr"),
    descriptionEn:value(formData,"descriptionEn"), categoryId:value(formData,"categoryId"),
    price:value(formData,"price"), currencyCode:value(formData,"currencyCode"), inventoryQty:value(formData,"inventoryQty")
  });
  if (!parsed.success) return { error: messages[locale].invalid };
  const { data: category } = await supabase.from("categories").select("id")
    .eq("id",parsed.data.categoryId).eq("is_active",true).maybeSingle();
  if (!category) return { error: messages[locale].invalid };
  const { data: currency } = await supabase.from("currencies").select("code")
    .eq("code",parsed.data.currencyCode).eq("is_active",true).maybeSingle();
  if (!currency) return { error: messages[locale].currency };
  const productId = value(formData,"productId");
  const status = value(formData,"status") || "draft";
  if (!["draft","published","archived"].includes(status)) return { error: messages[locale].invalid };
  const payload = {
    category_id:parsed.data.categoryId, slug:createSlug(parsed.data.nameEn),
    name_i18n:localizedFields(parsed.data.nameAr,parsed.data.nameFr,parsed.data.nameEn),
    description_i18n:localizedFields(parsed.data.descriptionAr,parsed.data.descriptionFr,parsed.data.descriptionEn),
    price:parsed.data.price, currency_code:parsed.data.currencyCode, inventory_qty:parsed.data.inventoryQty,
    ...(productId ? { status } : {})
  };
  if (productId) {
    const { data, error } = await supabase.from("products").update(payload)
      .eq("id",productId).eq("store_id",store.id).select("id").maybeSingle();
    if (error || !data) return { error:messages[locale].failed };
  } else {
    const { error } = await supabase.from("products").insert({ ...payload, store_id:store.id });
    if (error) return { error:messages[locale].failed };
  }
  revalidatePath(`/${locale}/partner`);
  revalidatePath(`/${locale}`);
  return { success:messages[locale].productSaved };
}

export async function updatePartnerOrderStatusAction(_previous:PartnerActionState,formData:FormData):Promise<PartnerActionState>{
 const locale=getLocale(formData);if(!locale)return {error:"Invalid locale."};
 const context=await getPartnerContext(locale);if("error" in context)return context;
 const orderId=value(formData,"orderId"),status=value(formData,"status");
 if(!/^[0-9a-f-]{36}$/i.test(orderId)||!["confirmed","preparing","ready_for_pickup","cancelled"].includes(status))return {error:messages[locale].invalid};
 const {error}=await context.supabase.rpc("update_order_status",{p_order_id:orderId,p_status:status,p_note:value(formData,"note")});
 if(error)return {error:messages[locale].failed};
 revalidatePath("/"+locale+"/partner");revalidatePath("/"+locale+"/orders");
 return {success:locale==="ar"?"تحدّثت حالة الطلب.":locale==="fr"?"Statut mis à jour.":"Order status updated."};
}
