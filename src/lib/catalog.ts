import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/lib/marketplace";

export type CatalogProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  currency: string;
  emoji: string;
  store: string;
  badge: string;
};

export const demoProducts: CatalogProduct[] = [
  {id:"demo-1",name:"سلة فطور بلدي",category:"food",price:18.5,currency:"TND",emoji:"🥐",store:"دار المونة",badge:"اختيار محلي"},
  {id:"demo-2",name:"حقيبة يد يومية",category:"fashion",price:49,currency:"TND",emoji:"👜",store:"Atelier Lina",badge:"صنع تونسي"},
  {id:"demo-3",name:"نبتة داخلية مع أصيص",category:"home",price:32,currency:"TND",emoji:"🪴",store:"Green Corner",badge:"الأكثر طلباً"},
  {id:"demo-4",name:"مجموعة عناية طبيعية",category:"beauty",price:27.9,currency:"TND",emoji:"🧴",store:"Natura",badge:"مكوّنات طبيعية"},
  {id:"demo-5",name:"سماعات لاسلكية",category:"electronics",price:89,currency:"TND",emoji:"🎧",store:"Tech House",badge:"جديد"},
  {id:"demo-6",name:"علبة حلويات تونسية",category:"food",price:24,currency:"TND",emoji:"🍪",store:"حلويات المدينة",badge:"هدية مميزة"}
];

function localized(value: unknown, locale: Locale): string {
  if (!value || typeof value !== "object") return "";
  const names = value as Record<string, unknown>;
  const selected = names[locale] ?? names.fr ?? names.en ?? names.ar;
  return typeof selected === "string" ? selected : "";
}

const categoryEmoji: Record<string,string> = {
  food:"🥐", fashion:"👗", home:"🪴", beauty:"🧴", electronics:"🎧"
};

export async function getCatalog(locale: Locale): Promise<{products:CatalogProduct[]; isDemo:boolean}> {
  const supabase = await createClient();
  if (!supabase) return {products:demoProducts,isDemo:true};

  const {data,error} = await supabase
    .from("products")
    .select("id,name_i18n,price,currency_code,categories(slug),stores!inner(name_i18n,status)")
    .eq("status","published")
    .eq("stores.status","active")
    .order("created_at",{ascending:false})
    .limit(24);

  if (error || !data) return {products:[],isDemo:false};

  const products = data.map((item) => {
    const store = Array.isArray(item.stores) ? item.stores[0] : item.stores;
    const category = Array.isArray(item.categories) ? item.categories[0] : item.categories;
    const slug = category && typeof category === "object" && "slug" in category && typeof category.slug === "string" ? category.slug : "";
    return {
      id:item.id,
      name:localized(item.name_i18n,locale),
      category:slug,
      price:Number(item.price),
      currency:item.currency_code,
      emoji:categoryEmoji[slug] ?? "🛍️",
      store:localized(store && typeof store === "object" && "name_i18n" in store ? store.name_i18n : null,locale),
      badge:locale === "ar" ? "متجر شريك" : locale === "fr" ? "Boutique partenaire" : "Local partner"
    };
  }).filter(item => item.name && item.store && Number.isFinite(item.price));

  return {products,isDemo:false};
}