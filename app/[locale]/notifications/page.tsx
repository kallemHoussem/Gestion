import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/lib/marketplace";
import { markNotificationReadAction } from "./actions";
const copy={ar:{title:"الإشعارات",empty:"ما عندك حتى إشعار جديد.",read:"مقروء",mark:"علّم كمقروء",back:"الرجوع للسوق"},fr:{title:"Notifications",empty:"Aucune notification pour le moment.",read:"Lu",mark:"Marquer comme lu",back:"Retour au marché"},en:{title:"Notifications",empty:"You're all caught up.",read:"Read",mark:"Mark as read",back:"Back to marketplace"}} as const;
export default async function NotificationsPage({params}:{params:Promise<{locale:string}>}){
 const {locale:raw}=await params;if(!isLocale(raw))redirect("/ar");const locale=raw,s=await createClient();
 if(!s)redirect("/"+locale+"/login");const {data:{user}}=await s.auth.getUser();if(!user)redirect("/"+locale+"/login");
 const {data}=await s.from("notifications").select("id,event_type,title,body,href,data,read_at,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(50);
 const c=copy[locale];
 return <main className="orders-shell"><div className="notification-heading"><div><p className="section-kicker">JIBLI · UPDATES</p><h1>{c.title}</h1></div><Link className="text-link" href={"/"+locale}>{c.back}</Link></div>
 {!data?.length?<p className="notification-empty">{c.empty}</p>:<section className="notification-list">{data.map(n=><article className={"notification-card"+(n.read_at?" is-read":"")} key={n.id}><div className="notification-card-top"><strong>{n.title}</strong><time>{new Date(n.created_at).toLocaleString(locale==="ar"?"ar-TN":locale==="fr"?"fr-FR":"en-US")}</time></div><p>{n.body}</p><div className="notification-actions"><Link className="text-link" href={String(n.href).replace(/^\/(ar|fr|en)/,"/"+locale)}>{locale==="ar"?"عرض التفاصيل":locale==="fr"?"Voir les détails":"View details"}</Link>{n.read_at?<span className="partner-status-pill">{c.read}</span>:<form action={markNotificationReadAction}><input type="hidden" name="locale" value={locale}/><input type="hidden" name="notificationId" value={n.id}/><button className="button button-light button-small" type="submit">{c.mark}</button></form>}</div></article>)}</section>}
 </main>;
}
