import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/lib/marketplace";

export type CatalogProduct = {
 id:string;name:string;category:string;price:number;currency:string;emoji:string;store:string;badge:string;imageUrl:string|null;
};
const demoCatalog = [
 {id:"demo-1",names:{ar:"سلة فطور بلدي",fr:"Panier petit-déjeuner",en:"Local breakfast basket"},category:"food",price:18.5,currency:"TND",emoji:"🥐",stores:{ar:"دار المونة",fr:"Dar El Mouna",en:"Dar El Mouna"},badge:{ar:"اختيار محلي",fr:"Sélection locale",en:"Local pick"}},
 {id:"demo-2",names:{ar:"حقيبة يد يومية",fr:"Sac à main quotidien",en:"Everyday handbag"},category:"fashion",price:49,currency:"TND",emoji:"👜",stores:{ar:"Atelier Lina",fr:"Atelier Lina",en:"Atelier Lina"},badge:{ar:"صنع تونسي",fr:"Création tunisienne",en:"Made in Tunisia"}},
 {id:"demo-3",names:{ar:"نبتة داخلية مع أصيص",fr:"Plante d’intérieur et pot",en:"Indoor plant with pot"},category:"home",price:32,currency:"TND",emoji:"🪴",stores:{ar:"Green Corner",fr:"Green Corner",en:"Green Corner"},badge:{ar:"الأكثر طلباً",fr:"Très demandé",en:"Popular"}},
 {id:"demo-4",names:{ar:"مجموعة عناية طبيعية",fr:"Coffret de soins naturels",en:"Natural care set"},category:"beauty",price:27.9,currency:"TND",emoji:"🧴",stores:{ar:"Natura",fr:"Natura",en:"Natura"},badge:{ar:"مكوّنات طبيعية",fr:"Ingrédients naturels",en:"Natural ingredients"}},
 {id:"demo-5",names:{ar:"سماعات لاسلكية",fr:"Écouteurs sans fil",en:"Wireless headphones"},category:"electronics",price:89,currency:"TND",emoji:"🎧",stores:{ar:"Tech House",fr:"Tech House",en:"Tech House"},badge:{ar:"جديد",fr:"Nouveau",en:"New"}},
 {id:"demo-6",names:{ar:"علبة حلويات تونسية",fr:"Boîte de pâtisseries tunisiennes",en:"Tunisian sweets box"},category:"food",price:24,currency:"TND",emoji:"🍪",stores:{ar:"حلويات المدينة",fr:"Douceurs de la Médina",en:"Medina Sweets"},badge:{ar:"هدية مميزة",fr:"Idée cadeau",en:"Gift idea"}}
] as const;
function getDemoProducts(locale:Locale):CatalogProduct[]{
 return demoCatalog.map(p=>({id:p.id,name:p.names[locale],category:p.category,price:p.price,currency:p.currency,emoji:p.emoji,store:p.stores[locale],badge:p.badge[locale],imageUrl:null}));
}
function localized(value:unknown,locale:Locale):string{
 if(!value||typeof value!=="object")return "";
 const names=value as Record<string,unknown>,selected=names[locale]??names.fr??names.en??names.ar;
 return typeof selected==="string"?selected:"";
}
const categoryEmoji:Record<string,string>={food:"🥐",fashion:"👗",home:"🪴",beauty:"🧴",electronics:"🎧"};
export async function getCatalog(locale:Locale):Promise<{products:CatalogProduct[];isDemo:boolean}>{
 const supabase=await createClient();
 if(!supabase)return {products:getDemoProducts(locale),isDemo:true};
 const {data,error}=await supabase.from("products").select("id,name_i18n,price,currency_code,image_paths,categories(slug),stores!inner(name_i18n,status)").eq("status","published").eq("stores.status","active").order("created_at",{ascending:false}).limit(24);
 if(error||!data)return {products:[],isDemo:false};
 const products=data.map(item=>{
  const store=Array.isArray(item.stores)?item.stores[0]:item.stores;
  const category=Array.isArray(item.categories)?item.categories[0]:item.categories;
  const slug=category&&typeof category==="object"&&"slug" in category&&typeof category.slug==="string"?category.slug:"";
  return {id:item.id,name:localized(item.name_i18n,locale),category:slug,price:Number(item.price),currency:item.currency_code,emoji:categoryEmoji[slug]??"🛍️",store:localized(store&&typeof store==="object"&&"name_i18n" in store?store.name_i18n:null,locale),badge:locale==="ar"?"متجر شريك":locale==="fr"?"Boutique partenaire":"Local partner",imageUrl:Array.isArray(item.image_paths)&&typeof item.image_paths[0]==="string"?supabase.storage.from("marketplace-product-images").getPublicUrl(item.image_paths[0]).data.publicUrl:null};
 }).filter(item=>item.name&&item.store&&Number.isFinite(item.price));
 return {products,isDemo:false};
}