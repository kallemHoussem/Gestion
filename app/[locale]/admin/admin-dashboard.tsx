"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Users, Store as StoreIcon, Package, Activity, Check, Pause, RotateCcw } from "lucide-react";
import { formatMoney, type Locale } from "@/lib/marketplace";
import { shortUserId } from "@/lib/admin";
import { setRoleStatusAction, setStoreStatusAction, setProductStatusAction, assignDriverAction, type AdminActionState } from "./actions";

type I18n = { ar?:string; fr?:string; en?:string };
type Role = { user_id:string; role_code:string; status:string; created_at:string };
type Store = { id:string; owner_id:string; slug:string; name_i18n:I18n; status:string; created_at:string };
type Product = { id:string; store_id:string; slug:string; name_i18n:I18n; price:number; currency_code:string; inventory_qty:number; status:string; created_at:string };
type Profile = { full_name:string|null; phone:string|null; locale:string };
type Log = { id:string; actor_id:string|null; action:string; entity_type:string; entity_id:string|null; created_at:string };
type FulfillmentOrder={id:string;order_number:string;status:string;total:number;currency_code:string;created_at:string;assigned_driver_id:string|null;stores:{name_i18n:I18n}|null};
type Analytics={total_orders:number;orders_today:number;open_orders:number;delivered_orders:number;cancelled_orders:number;active_stores:number;active_partners:number;active_drivers:number;published_products:number;revenue_by_currency:{currency:string;amount:number}[];cod_outstanding_by_currency:{currency:string;amount:number}[];daily_orders:{day:string;orders:number}[]};

const copy = {
 ar:{title:"لوحة الإدارة",sub:"مراقبة الشركاء والمتاجر والمنتجات",back:"الرجوع للسوق",analytics:"مؤشرات السوق",totalOrders:"إجمالي الطلبات",today:"طلبات اليوم",openOrders:"طلبات جارية",delivered:"تم تسليمها",cancelled:"ملغاة",activeStores:"متاجر نشطة",activePartners:"شركاء نشطون",activeDrivers:"سائقون نشطون",publishedProducts:"منتجات منشورة",revenue:"مداخيل الطلبات المسلّمة",codOutstanding:"مبالغ الدفع عند الاستلام غير المحصّلة",lastSevenDays:"الطلبات خلال 7 أيام",roles:"طلبات وصلاحيات الشركاء والسائقين",stores:"إدارة المتاجر",products:"مراجعة المنتجات",activity:"آخر الأنشطة",pending:"قيد المراجعة",active:"مفعّل",suspended:"موقوف",draft:"مسودة",published:"منشور",archived:"مؤرشف",partner:"شريك",driver:"سائق",approve:"موافقة",suspend:"إيقاف",restore:"إعادة تفعيل",keep:"إبقاء قيد المراجعة",publish:"نشر",archive:"أرشفة",makeDraft:"إرجاع لمسودة",owner:"صاحب الحساب",empty:"ما فما حتى عنصر في القائمة.",saved:"تم التحديث",error:"تعذّر تنفيذ العملية",items:"عنصر",store:"متجر",unknown:"مستخدم",fulfillment:"تعيين السائقين",assign:"تعيين سائق",unassigned:"بدون سائق",selectDriver:"اختر السائق",ready_for_pickup:"جاهز للاستلام",out_for_delivery:"في الطريق"},
 fr:{title:"Administration",sub:"Gérez les partenaires, boutiques et produits",back:"Retour au marché",analytics:"Indicateurs du marché",totalOrders:"Commandes totales",today:"Commandes aujourd'hui",openOrders:"Commandes en cours",delivered:"Livrées",cancelled:"Annulées",activeStores:"Boutiques actives",activePartners:"Partenaires actifs",activeDrivers:"Livreurs actifs",publishedProducts:"Produits publiés",revenue:"Revenus des commandes livrées",codOutstanding:"Paiements à la livraison en attente",lastSevenDays:"Commandes sur 7 jours",roles:"Demandes et accès partenaires / livreurs",stores:"Gestion des boutiques",products:"Modération des produits",activity:"Activité récente",pending:"En attente",active:"Actif",suspended:"Suspendu",draft:"Brouillon",published:"Publié",archived:"Archivé",partner:"Partenaire",driver:"Livreur",approve:"Approuver",suspend:"Suspendre",restore:"Réactiver",keep:"Laisser en attente",publish:"Publier",archive:"Archiver",makeDraft:"Remettre en brouillon",owner:"Propriétaire",empty:"Aucun élément.",saved:"Mise à jour effectuée",error:"Action impossible",items:"éléments",store:"Boutique",unknown:"Utilisateur",fulfillment:"Affectation des livreurs",assign:"Affecter un livreur",unassigned:"Sans livreur",selectDriver:"Choisir un livreur",ready_for_pickup:"Prête à retirer",out_for_delivery:"En livraison"},
 en:{title:"Admin dashboard",sub:"Review partners, stores and marketplace products",back:"Back to marketplace",analytics:"Marketplace analytics",totalOrders:"Total orders",today:"Orders today",openOrders:"Open orders",delivered:"Delivered",cancelled:"Cancelled",activeStores:"Active stores",activePartners:"Active partners",activeDrivers:"Active drivers",publishedProducts:"Published products",revenue:"Revenue from delivered orders",codOutstanding:"Outstanding cash on delivery",lastSevenDays:"Orders over the last 7 days",roles:"Partner & driver access",stores:"Store management",products:"Product moderation",activity:"Recent activity",pending:"Pending",active:"Active",suspended:"Suspended",draft:"Draft",published:"Published",archived:"Archived",partner:"Partner",driver:"Driver",approve:"Approve",suspend:"Suspend",restore:"Reactivate",keep:"Keep pending",publish:"Publish",archive:"Archive",makeDraft:"Move to draft",owner:"Account owner",empty:"Nothing to review here yet.",saved:"Status updated",error:"The action could not be completed",items:"items",store:"Store",unknown:"User",fulfillment:"Driver assignments",assign:"Assign driver",unassigned:"Unassigned",selectDriver:"Select driver",ready_for_pickup:"Ready for pickup",out_for_delivery:"Out for delivery"}
} as const;

function Feedback({state}:{state:AdminActionState}) {
 if (!state.error&&!state.success) return null;
 return <span className={state.error?"admin-feedback is-error":"admin-feedback"} role="status">{state.error||state.success}</span>;
}
function RoleModeration({locale,row,t}:{locale:Locale;row:Role;t:typeof copy[Locale]}) {
 const [state,action,pending]=useActionState(setRoleStatusAction,{});
 return <form action={action} className="admin-actions">
  <input type="hidden" name="locale" value={locale}/><input type="hidden" name="userId" value={row.user_id}/><input type="hidden" name="roleCode" value={row.role_code}/>
  {row.status!=="active"&&<button name="status" value="active" className="button button-dark button-small" disabled={pending}><Check size={14}/>{t.approve}</button>}
  {row.status!=="suspended"&&<button name="status" value="suspended" className="button button-light button-small" disabled={pending}><Pause size={14}/>{t.suspend}</button>}
  {row.status!=="pending"&&<button name="status" value="pending" className="button button-light button-small" disabled={pending}><RotateCcw size={14}/>{t.keep}</button>}
  <Feedback state={state}/>
 </form>;
}
function StoreModeration({locale,row,t}:{locale:Locale;row:Store;t:typeof copy[Locale]}) {
 const [state,action,pending]=useActionState(setStoreStatusAction,{});
 return <form action={action} className="admin-actions">
  <input type="hidden" name="locale" value={locale}/><input type="hidden" name="storeId" value={row.id}/>
  {row.status!=="active"&&<button name="status" value="active" className="button button-dark button-small" disabled={pending}><Check size={14}/>{t.approve}</button>}
  {row.status!=="suspended"&&<button name="status" value="suspended" className="button button-light button-small" disabled={pending}><Pause size={14}/>{t.suspend}</button>}
  {row.status!=="pending"&&<button name="status" value="pending" className="button button-light button-small" disabled={pending}><RotateCcw size={14}/>{t.keep}</button>}
  <Feedback state={state}/>
 </form>;
}
function ProductModeration({locale,row,t}:{locale:Locale;row:Product;t:typeof copy[Locale]}) {
 const [state,action,pending]=useActionState(setProductStatusAction,{});
 return <form action={action} className="admin-actions">
  <input type="hidden" name="locale" value={locale}/><input type="hidden" name="productId" value={row.id}/>
  {row.status!=="published"&&<button name="status" value="published" className="button button-dark button-small" disabled={pending}><Check size={14}/>{t.publish}</button>}
  {row.status!=="archived"&&<button name="status" value="archived" className="button button-light button-small" disabled={pending}><Pause size={14}/>{t.archive}</button>}
  {row.status!=="draft"&&<button name="status" value="draft" className="button button-light button-small" disabled={pending}><RotateCcw size={14}/>{t.makeDraft}</button>}
  <Feedback state={state}/>
 </form>;
}
function AssignDriver({locale,row,drivers,t}:{locale:Locale;row:FulfillmentOrder;drivers:Role[];t:typeof copy[Locale]}) {
 const [state,action,pending]=useActionState(assignDriverAction,{});
 return <form action={action} className="admin-actions admin-assign-form">
  <input type="hidden" name="locale" value={locale}/><input type="hidden" name="orderId" value={row.id}/>
  <select name="driverId" required defaultValue={row.assigned_driver_id||""} aria-label={t.selectDriver}><option value="" disabled>{t.selectDriver}</option>{drivers.map(driver=><option key={driver.user_id} value={driver.user_id}>{shortUserId(driver.user_id)}</option>)}</select>
  <button className="button button-dark button-small" disabled={pending}>{pending?"…":t.assign}</button><Feedback state={state}/>
 </form>;
}
function Status({value,t}:{value:string;t:typeof copy[Locale]}) {
 const label=(t as Record<string,string>)[value]||value;
 return <span className={"partner-status-pill status-"+value}>{label}</span>;
}
function dateLabel(value:string,locale:Locale) {
 return new Intl.DateTimeFormat(locale==="ar"?"ar-TN":locale==="fr"?"fr-FR":"en-GB",{dateStyle:"medium"}).format(new Date(value));
}

export function AdminDashboard({locale,roles,stores,products,profiles,storeNames,logs,orders,drivers,metrics}:{locale:Locale;roles:Role[];stores:Store[];products:Product[];profiles:Record<string,Profile>;storeNames:Record<string,I18n>;logs:Log[];orders:FulfillmentOrder[];drivers:Role[];metrics:Analytics|null}) {
 const t=copy[locale], pendingRoles=roles.filter(x=>x.status==="pending").length, pendingStores=stores.filter(x=>x.status==="pending").length, draftProducts=products.filter(x=>x.status==="draft").length;
 const name=(id:string)=>profiles[id]?.full_name||t.unknown+" · "+shortUserId(id);
 const localized=(value:I18n)=>value?.[locale]||value?.en||value?.fr||value?.ar||"—";
 return <main className="admin-shell">
  <header className="admin-header"><Link href={"/"+locale} className="partner-back"><ArrowLeft size={16}/>{t.back}</Link><span className="partner-mark"><ShieldCheck/></span></header>
  <div className="admin-heading"><span className="section-kicker">JIBLI · CONTROL CENTER</span><h1>{t.title}</h1><p>{t.sub}</p></div>
  <section className="admin-stats">
   <article><Users/><span>{t.roles}</span><strong>{pendingRoles}</strong><small>{t.pending}</small></article>
   <article><StoreIcon/><span>{t.stores}</span><strong>{pendingStores}</strong><small>{t.pending}</small></article>
   <article><Package/><span>{t.products}</span><strong>{draftProducts}</strong><small>{t.draft}</small></article>
   <article><Activity/><span>{t.activity}</span><strong>{logs.length}</strong><small>{t.items}</small></article>
  </section>
  <section className="admin-panel admin-analytics">
   <div className="admin-section-heading"><div><span className="section-kicker">00 · BUSINESS OVERVIEW</span><h2>{t.analytics}</h2></div></div>
   {metrics?<>
    <div className="admin-stats admin-analytics-stats">
     {[[t.totalOrders,metrics.total_orders],[t.today,metrics.orders_today],[t.openOrders,metrics.open_orders],[t.delivered,metrics.delivered_orders],[t.cancelled,metrics.cancelled_orders],[t.activeStores,metrics.active_stores],[t.activePartners,metrics.active_partners],[t.activeDrivers,metrics.active_drivers],[t.publishedProducts,metrics.published_products]].map(([label,value])=><article key={String(label)}><span>{label}</span><strong>{Number(value).toLocaleString(locale==="ar"?"ar-TN":locale==="fr"?"fr-FR":"en-US")}</strong></article>)}
    </div>
    <div className="admin-analytics-money"><article><strong>{t.revenue}</strong>{metrics.revenue_by_currency.length?metrics.revenue_by_currency.map(x=><span key={x.currency}>{formatMoney(Number(x.amount),x.currency,locale)}</span>):<span>—</span>}</article><article><strong>{t.codOutstanding}</strong>{metrics.cod_outstanding_by_currency.length?metrics.cod_outstanding_by_currency.map(x=><span key={x.currency}>{formatMoney(Number(x.amount),x.currency,locale)}</span>):<span>—</span>}</article></div>
    <div className="admin-week-chart"><h3>{t.lastSevenDays}</h3>{metrics.daily_orders.map(day=><div className="admin-week-row" key={day.day}><time>{new Intl.DateTimeFormat(locale==="ar"?"ar-TN":locale==="fr"?"fr-FR":"en-GB",{day:"2-digit",month:"short"}).format(new Date(day.day+"T12:00:00"))}</time><div><i style={{width:Math.max(2,metrics.daily_orders.length?Number(day.orders)/Math.max(1,...metrics.daily_orders.map(x=>Number(x.orders)))*100:0)+"%"}}/></div><b>{Number(day.orders)}</b></div>)}</div>
   </>:<p className="admin-empty">{t.empty}</p>}
  </section>
  <section className="admin-panel">
   <div className="admin-section-heading"><div><span className="section-kicker">01 · ACCESS CONTROL</span><h2>{t.roles}</h2></div><span className="admin-count">{roles.length}</span></div>
   {roles.length===0?<p className="admin-empty">{t.empty}</p>:<div className="admin-list">{roles.map(row=><article className="admin-row" key={row.user_id+row.role_code}><div className="admin-row-main"><strong>{name(row.user_id)}</strong><span>{t[row.role_code as "partner"|"driver"]} · {shortUserId(row.user_id)}</span><small>{dateLabel(row.created_at,locale)}</small></div><Status value={row.status} t={t}/><RoleModeration locale={locale} row={row} t={t}/></article>)}</div>}
  </section>
  <section className="admin-panel">
   <div className="admin-section-heading"><div><span className="section-kicker">02 · STORE QUALITY</span><h2>{t.stores}</h2></div><span className="admin-count">{stores.length}</span></div>
   {stores.length===0?<p className="admin-empty">{t.empty}</p>:<div className="admin-list">{stores.map(row=><article className="admin-row" key={row.id}><div className="admin-row-main"><strong>{localized(row.name_i18n)}</strong><span>{row.slug} · {t.owner}: {name(row.owner_id)}</span><small>{dateLabel(row.created_at,locale)}</small></div><Status value={row.status} t={t}/><StoreModeration locale={locale} row={row} t={t}/></article>)}</div>}
  </section>
  <section className="admin-panel">
   <div className="admin-section-heading"><div><span className="section-kicker">03 · CATALOGUE REVIEW</span><h2>{t.products}</h2></div><span className="admin-count">{products.length}</span></div>
   {products.length===0?<p className="admin-empty">{t.empty}</p>:<div className="admin-list">{products.map(row=><article className="admin-row admin-product-row" key={row.id}><div className="admin-row-main"><strong>{localized(row.name_i18n)}</strong><span>{localized(storeNames[row.store_id]||{})} · {formatMoney(row.price,row.currency_code,locale)} · {row.inventory_qty}</span><small>{row.slug} · {dateLabel(row.created_at,locale)}</small></div><Status value={row.status} t={t}/><ProductModeration locale={locale} row={row} t={t}/></article>)}</div>}
  </section>
  <section className="admin-panel">
   <div className="admin-section-heading"><div><span className="section-kicker">AUDIT TRAIL</span><h2>{t.activity}</h2></div><span className="admin-count">{logs.length}</span></div>
   {logs.length===0?<p className="admin-empty">{t.empty}</p>:<div className="admin-list">{logs.map(row=><article className="admin-row" key={row.id}><div className="admin-row-main"><strong>{row.action} · {row.entity_type}</strong><span>{row.entity_id||"—"} · {row.actor_id?shortUserId(row.actor_id):"system"}</span></div><small>{dateLabel(row.created_at,locale)}</small></article>)}</div>}
  </section>
  <section className="admin-panel">
   <div className="admin-section-heading"><div><span className="section-kicker">FULFILLMENT</span><h2>{t.fulfillment}</h2></div><span className="admin-count">{orders.length}</span></div>
   {orders.length===0?<p className="admin-empty">{t.empty}</p>:<div className="admin-list">{orders.map(row=><article className="admin-row" key={row.id}>
    <div className="admin-row-main"><strong>{row.order_number} · {row.stores?.name_i18n?.[locale]||row.stores?.name_i18n?.en||t.store}</strong><span>{(t as Record<string,string>)[row.status]||row.status} · {formatMoney(row.total,row.currency_code,locale)}</span><small>{row.assigned_driver_id?shortUserId(row.assigned_driver_id):t.unassigned}</small></div>
    <Status value={row.status} t={t}/>{drivers.length>0&&<AssignDriver locale={locale} row={row} drivers={drivers} t={t}/>}
   </article>)}</div>}
  </section>
  <footer className="partner-footer">© 2026 Jibli Marketplace · {t.title}</footer>
 </main>;
}
