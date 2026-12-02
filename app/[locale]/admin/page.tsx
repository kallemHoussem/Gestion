import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/lib/marketplace";
import { AdminDashboard } from "./admin-dashboard";

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) redirect("/ar");
  const locale = rawLocale;
  const supabase = await createClient();
  if (!supabase) redirect("/" + locale + "/login?next=" + encodeURIComponent("/" + locale + "/admin"));
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/" + locale + "/login?next=" + encodeURIComponent("/" + locale + "/admin"));

  const { data: adminRole, error: roleError } = await supabase.from("user_roles").select("status")
    .eq("user_id", user.id).eq("role_code", "super_admin").maybeSingle();
  if (roleError || adminRole?.status !== "active") redirect("/" + locale);

  const [rolesResult, storesResult, productsResult, logsResult] = await Promise.all([
    supabase.from("user_roles").select("user_id,role_code,status,created_at")
      .in("role_code", ["partner", "driver"]).order("created_at", { ascending: false }).limit(100),
    supabase.from("stores").select("id,owner_id,slug,name_i18n,status,created_at")
      .order("created_at", { ascending: false }).limit(100),
    supabase.from("products").select("id,store_id,slug,name_i18n,price,currency_code,inventory_qty,status,created_at")
      .order("created_at", { ascending: false }).limit(100),
    supabase.from("audit_logs").select("id,actor_id,action,entity_type,entity_id,created_at")
      .order("created_at", { ascending: false }).limit(20)
  ]);

  const roles = rolesResult.data ?? [];
  const stores = storesResult.data ?? [];
  const products = productsResult.data ?? [];
  const ids = [...new Set([...roles.map(x => x.user_id), ...stores.map(x => x.owner_id)])];
  const profilesResult = ids.length
    ? await supabase.from("profiles").select("id,full_name,phone,locale").in("id", ids)
    : { data: [] };
  const profiles = Object.fromEntries((profilesResult.data ?? []).map(x => [x.id, x]));
  const storeNames = Object.fromEntries(stores.map(x => [x.id, x.name_i18n as Record<string,string>]));
  return <AdminDashboard locale={locale} roles={roles} stores={stores}
    products={products.map(x => ({ ...x, price: Number(x.price) }))}
    profiles={profiles} storeNames={storeNames} logs={logsResult.data ?? []}/>;
}
