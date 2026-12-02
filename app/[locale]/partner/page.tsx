import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/lib/marketplace";
import { PartnerDashboard } from "./partner-dashboard";

export default async function PartnerPage({ params }: { params: Promise<{ locale:string }> }) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) redirect("/ar");
  const locale = rawLocale;
  const supabase = await createClient();
  if (!supabase) redirect("/"+locale+"/login?next="+encodeURIComponent("/"+locale+"/partner"));
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/"+locale+"/login?next="+encodeURIComponent("/"+locale+"/partner"));

  const { data: role } = await supabase.from("user_roles").select("status")
    .eq("user_id",user.id).eq("role_code","partner").maybeSingle();
  const roleStatus = role?.status ?? null;

  let store: {id:string;slug:string;status:string;name_i18n:Record<string,string>;description_i18n:Record<string,string>} | null = null;
  let categories: {id:string;slug:string;name_i18n:Record<string,string>}[] = [];
  let currencies: {code:string;symbol:string}[] = [];
  let products: {
    id:string;slug:string;name_i18n:Record<string,string>;description_i18n:Record<string,string>;
    price:number;currency_code:string;inventory_qty:number;status:string;category_id:string|null;image_paths:string[];
  }[] = [];

  if (roleStatus === "active") {
    const { data: storeData } = await supabase.from("stores")
      .select("id,slug,status,name_i18n,description_i18n").eq("owner_id",user.id)
      .order("created_at",{ascending:false}).limit(1).maybeSingle();
    store = storeData;
    if (store?.status === "active") {
      const [categoryResult,currencyResult,productResult] = await Promise.all([
        supabase.from("categories").select("id,slug,name_i18n").eq("is_active",true).order("sort_order"),
        supabase.from("currencies").select("code,symbol").eq("is_active",true).order("code"),
        supabase.from("products").select("id,slug,name_i18n,description_i18n,price,currency_code,inventory_qty,status,category_id,image_paths")
          .eq("store_id",store.id).order("created_at",{ascending:false}).limit(50)
      ]);
      categories = categoryResult.data ?? [];
      currencies = currencyResult.data ?? [];
      products = (productResult.data ?? []).map(item=>({...item,price:Number(item.price)}));
    }
  }

  return <PartnerDashboard locale={locale} roleStatus={roleStatus} store={store}
    categories={categories} currencies={currencies} products={products}/>;
}
