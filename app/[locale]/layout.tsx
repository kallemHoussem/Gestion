import Link from "next/link";
import { redirect } from "next/navigation";
import { isLocale } from "@/lib/marketplace";
import { createClient } from "@/lib/supabase/server";
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
 const { locale } = await params;if (!isLocale(locale)) redirect("/ar");
 const supabase=await createClient();const {data:{user}}=supabase?await supabase.auth.getUser():{data:{user:null}};
 let unread=0;if(user){const {count}=await supabase!.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",user.id).is("read_at",null);unread=count??0;}
 return <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>{user?<div className="global-account-nav"><Link href={"/"+locale+"/notifications"}>{locale==="ar"?"الإشعارات":locale==="fr"?"Notifications":"Notifications"}{unread>0?<span>{unread}</span>:null}</Link><Link href={"/"+locale+"/orders"}>{locale==="ar"?"طلباتي":locale==="fr"?"Commandes":"Orders"}</Link></div>:null}{children}</div>;
}
