"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Users, Store as StoreIcon, Package, Activity, Check, Pause, RotateCcw } from "lucide-react";
import { formatMoney, type Locale } from "@/lib/marketplace";
import { shortUserId } from "@/lib/admin";
import { setRoleStatusAction, setStoreStatusAction, setProductStatusAction, type AdminActionState } from "./actions";

type I18n = { ar?:string; fr?:string; en?:string };
type Role = { user_id:string; role_code:string; status:string; created_at:string };
type Store = { id:string; owner_id:string; slug:string; name_i18n:I18n; status:string; created_at:string };
type Product = { id:string; store_id:string; slug:string; name_i18n:I18n; price:number; currency_code:string; inventory_qty:number; status:string; created_at:string };
type Profile = { full_name:string|null; phone:string|null; locale:string };
type Log = { id:string; actor_id:string|null; action:string; entity_type:string; entity_id:string|null; created_at:string };

const copy = {
 ar:{title:"لوحة الإدارة",sub:"مراقبة الشركاء والمتاجر والمنتجات",back:"الرجوع للسوق",roles:"طلبات وصلاحيات الشركاء والسائقين",stores:"إدارة المتاجر",products:"مراجعة المنتجات",activity:"آخر الأنشطة",pending:"قيد المراجعة",active:"مفعّل",suspended:"موقوف",draft:"مسودة",published:"منشور",archived:"مؤرشف",partner:"شريك",driver:"سائق",approve:"موافقة",suspend:"إيقاف",restore:"إعادة تفعيل",keep:"إبقاء قيد المراجعة",publish:"نشر",archive:"أرشفة",makeDraft:"إرجاع لمسودة",owner:"صاحب الحساب",empty:"ما فما حتى عنصر في القائمة.",saved:"تم التحديث",error:"تعذّر تنفيذ العملية",items:"عنصر",store:"متجر",unknown:"مستخدم"},
 fr:{title:"Administration",sub:"Gérez les partenaires, boutiques et produits",back:"Retour au marché",roles:"Demandes et accès partenaires / livreurs",stores:"Gestion des boutiques",products:"Modération des produits",activity:"Activité récente",pending:"En attente",active:"Actif",suspended:"Suspendu",draft:"Brouillon",published:"Publié",archived:"Archivé",partner:"Partenaire",driver:"Livreur",approve:"Approuver",suspend:"Suspendre",restore:"Réactiver",keep:"Laisser en attente",publish:"Publier",archive:"Archiver",makeDraft:"Remettre en brouillon",owner:"Propriétaire",empty:"Aucun élément.",saved:"Mise à jour effectuée",error:"Action impossible",items:"éléments",store:"Boutique",unknown:"Utilisateur"},
 en:{title:"Admin dashboard",sub:"Review partners, stores and marketplace products",back:"Back to marketplace",roles:"Partner & driver access",stores:"Store management",products:"Product moderation",activity:"Recent activity",pending:"Pending",active:"Active",suspended:"Suspended",draft:"Draft",published:"Published",archived:"Archived",partner:"Partner",driver:"Driver",approve:"Approve",suspend:"Suspend",restore:"Reactivate",keep:"Keep pending",publish:"Publish",archive:"Archive",makeDraft:"Move to draft",owner:"Account owner",empty:"Nothing to review here yet.",saved:"Status updated",error:"The action could not be completed",items:"items",store:"Store",unknown:"User"}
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
function Status({value,t}:{value:string;t:typeof copy[Locale]}) {
 const label=(t as Record<string,string>)[value]||value;
 return <span className={"partner-status-pill status-"+value}>{label}</span>;
}
function dateLabel(value:string,locale:Locale) {
 return new Intl.DateTimeFormat(locale==="ar"?"ar-TN":locale==="fr"?"fr-FR":"en-GB",{dateStyle:"medium"}).format(new Date(value));
}

export function AdminDashboard({locale,roles,stores,products,profiles,storeNames,logs}:{locale:Locale;roles:Role[];stores:Store[];products:Product[];profiles:Record<string,Profile>;storeNames:Record<string,I18n>;logs:Log[]}) {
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
   <div className="admin-section-heading"><div><span className="section-kicker">04 · AUDIT TRAIL</span><h2>{t.activity}</h2></div><span className="admin-count">{logs.length}</span></div>
   {logs.length===0?<p className="admin-empty">{t.empty}</p>:<div className="admin-list">{logs.map(row=><article className="admin-row" key={row.id}><div className="admin-row-main"><strong>{row.action} · {row.entity_type}</strong><span>{row.entity_id||"—"} · {row.actor_id?shortUserId(row.actor_id):"system"}</span></div><small>{dateLabel(row.created_at,locale)}</small></article>)}</div>}
  </section>
  <footer className="partner-footer">© 2026 Jibli Marketplace · {t.title}</footer>
 </main>;
}
