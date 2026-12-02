"use client";

import { useActionState } from "react";
import { ArrowLeft, Clock3, PackagePlus, Store as StoreIcon } from "lucide-react";
import { requestPartnerAction, createStoreAction, updateStoreAction, saveProductAction, updatePartnerOrderStatusAction, type PartnerActionState } from "./actions";
import type { Locale } from "@/lib/marketplace";
import { formatMoney } from "@/lib/marketplace";
import { ProductImageManager } from "./product-image-manager";

type I18n = { ar?: string; fr?: string; en?: string };
type StoreData = { id:string; slug:string; status:string; name_i18n:I18n; description_i18n:I18n; delivery_fee:number };
type Category = { id:string; slug:string; name_i18n:I18n };
type Currency = { code:string; symbol:string };
type Product = { id:string; slug:string; name_i18n:I18n; description_i18n:I18n; price:number; currency_code:string; inventory_qty:number; status:string; category_id:string|null; image_paths:string[] };
type PartnerOrder={id:string;order_number:string;status:string;total:number;currency_code:string;created_at:string;delivery_address:Record<string,string>;customer_note:string;assigned_driver_id:string|null;order_items:{id:string;product_name_i18n:I18n;quantity:number;line_total:number}[]};

const words = {
  ar: {
    title:"مساحة الشريك", subtitle:"إدارة متجرك ومنتجاتك في جيبلي", request:"اطلب الانضمام كشريك", requestHint:"قدّم طلبك للإدارة. بعد الموافقة، تنجم تسجّل متجرك.", pendingRole:"طلب الشراكة قيد المراجعة", suspended:"تم إيقاف صلاحية الشريك. تواصل مع الإدارة.",
    store:"بيانات المتجر", storeHint:"عرّف متجرك باللغات الثلاث. المتجر يمرّ بمراجعة قبل التفعيل.", name:"اسم المتجر", desc:"وصف المتجر", saveStore:"إرسال المتجر للمراجعة", saveStoreUpdate:"حفظ التعديلات", storePending:"المتجر قيد المراجعة", storeSuspended:"المتجر موقوف حالياً", storeActive:"المتجر مفعّل",
    products:"منتجات المتجر", addProduct:"إضافة منتج", editProduct:"تعديل المنتج", productName:"اسم المنتج", productDesc:"وصف المنتج", category:"الصنف", price:"السعر", currency:"العملة", stock:"المخزون", status:"الحالة", draft:"مسودة", published:"منشور", archived:"مؤرشف", save:"حفظ المنتج", empty:"ما زلت ما أضفت حتى منتج.", arabic:"العربية", french:"الفرنسية", english:"الإنجليزية", signIn:"سجّل الدخول", error:"صار مشكل، راجع البيانات وحاول مجدداً.", noCategories:"ما فماش أصناف مفعّلة حالياً.", back:"الرجوع للسوق",orders:"طلبات المتجر",emptyOrders:"ما فما حتى طلبات توا.",orderCustomer:"الحريف",confirmOrder:"قبول الطلب",prepareOrder:"بدء التحضير",readyOrder:"جاهز للاستلام",cancelOrder:"إلغاء الطلب",pending:"في الانتظار",confirmed:"تم التأكيد",preparing:"قيد التحضير",ready_for_pickup:"جاهز للاستلام",cancelled:"ملغي",driverAssigned:"تم تعيين سائق",total:"الإجمالي",deliveryFee:"معلوم التوصيل",feeHint:"بنفس عملة منتجات المتجر."
  },
  fr: {
    title:"Espace partenaire", subtitle:"Gérez votre boutique et vos produits sur Jibli", request:"Demander le statut partenaire", requestHint:"Envoyez votre demande. Après approbation, vous pourrez enregistrer votre boutique.", pendingRole:"Demande partenaire en cours d'examen", suspended:"Votre accès partenaire est suspendu. Contactez l'administration.",
    store:"Informations de la boutique", storeHint:"Présentez votre boutique dans les trois langues. Elle sera vérifiée avant activation.", name:"Nom de la boutique", desc:"Description", saveStore:"Soumettre la boutique", saveStoreUpdate:"Enregistrer les modifications", storePending:"Boutique en attente", storeSuspended:"Boutique suspendue", storeActive:"Boutique active",
    products:"Produits de la boutique", addProduct:"Ajouter un produit", editProduct:"Modifier le produit", productName:"Nom du produit", productDesc:"Description du produit", category:"Catégorie", price:"Prix", currency:"Devise", stock:"Stock", status:"Statut", draft:"Brouillon", published:"Publié", archived:"Archivé", save:"Enregistrer", empty:"Aucun produit pour le moment.", arabic:"Arabe", french:"Français", english:"Anglais", signIn:"Se connecter", error:"Une erreur est survenue. Vérifiez les champs.", noCategories:"Aucune catégorie active.", back:"Retour au marché",orders:"Commandes de la boutique",emptyOrders:"Aucune commande.",orderCustomer:"Client",confirmOrder:"Accepter",prepareOrder:"Préparer",readyOrder:"Prête à retirer",cancelOrder:"Annuler",pending:"En attente",confirmed:"Confirmée",preparing:"En préparation",ready_for_pickup:"Prête à retirer",cancelled:"Annulée",driverAssigned:"Livreur assigné",total:"Total",deliveryFee:"Frais de livraison",feeHint:"Dans la devise des produits."
  },
  en: {
    title:"Partner workspace", subtitle:"Manage your Jibli store and products", request:"Apply to become a partner", requestHint:"Send your request for review. Once approved, you can register your store.", pendingRole:"Partner application under review", suspended:"Partner access is suspended. Please contact the platform team.",
    store:"Store details", storeHint:"Describe your store in all three languages. It will be reviewed before activation.", name:"Store name", desc:"Store description", saveStore:"Submit store for review", saveStoreUpdate:"Save changes", storePending:"Store awaiting approval", storeSuspended:"Store suspended", storeActive:"Store active",
    products:"Store products", addProduct:"Add a product", editProduct:"Edit product", productName:"Product name", productDesc:"Product description", category:"Category", price:"Price", currency:"Currency", stock:"Inventory", status:"Status", draft:"Draft", published:"Published", archived:"Archived", save:"Save product", empty:"No products added yet.", arabic:"Arabic", french:"French", english:"English", signIn:"Sign in", error:"Something went wrong. Check the fields and try again.", noCategories:"No active categories are available.", saveFirst:"Save the product before adding images.", back:"Back to marketplace",orders:"Store orders",emptyOrders:"No orders yet.",orderCustomer:"Customer",confirmOrder:"Accept order",prepareOrder:"Start preparing",readyOrder:"Ready for pickup",cancelOrder:"Cancel order",pending:"Pending",confirmed:"Confirmed",preparing:"Preparing",ready_for_pickup:"Ready for pickup",cancelled:"Cancelled",driverAssigned:"Driver assigned",total:"Total",deliveryFee:"Delivery fee",feeHint:"In the store product currency."
  }
} as const;

function Feedback({state}:{state:PartnerActionState}) {
  if (!state.error && !state.success) return null;
  return <p className={state.error ? "partner-feedback is-error" : "partner-feedback"} role="status">{state.error || state.success}</p>;
}

function Field({label,name,required=true,defaultValue=""}:{label:string;name:string;required?:boolean;defaultValue?:string}) {
  return <label className="partner-field">{label}<input name={name} required={required} defaultValue={defaultValue} maxLength={name.startsWith("description")?1000:120}/></label>;
}

function LocalizedFields({locale,kind,initial,entity="product"}:{locale:Locale;kind:"name"|"description";initial?:I18n;entity?:"store"|"product"}) {
  const t=words[locale], label=kind==="name"?(entity==="store"?t.name:t.productName):(entity==="store"?t.desc:t.productDesc), required=kind==="name";
  return <div className="partner-localized">
    <Field label={t.arabic+" · "+label} name={kind+"Ar"} required={required} defaultValue={initial?.ar}/>
    <Field label={t.french+" · "+label} name={kind+"Fr"} required={required} defaultValue={initial?.fr}/>
    <Field label={t.english+" · "+label} name={kind+"En"} required={required} defaultValue={initial?.en}/>
  </div>;
}

export function PartnerDashboard({locale,roleStatus,store,categories,currencies,products,orders}:{locale:Locale;roleStatus:string|null;store:StoreData|null;categories:Category[];currencies:Currency[];products:Product[];orders:PartnerOrder[]}) {
  const t=words[locale];
  const [requestState,requestAction,pendingRequest]=useActionState(requestPartnerAction,{});
  const back=locale==="ar"?"→": "←";
  return <main className="partner-shell">
    <header className="partner-header">
      <a href={"/"+locale} className="partner-back"><ArrowLeft size={16}/> {t.back}</a>
      <span className="partner-mark">ج</span>
    </header>
    <div className="partner-heading"><span className="section-kicker">JIBLI · PARTNER</span><h1>{t.title}</h1><p>{t.subtitle}</p></div>

    {!roleStatus && <section className="partner-panel partner-application"><div className="partner-icon"><StoreIcon/></div><h2>{t.request}</h2><p>{t.requestHint}</p><form action={requestAction}><input type="hidden" name="locale" value={locale}/><button className="button button-dark" disabled={pendingRequest}>{pendingRequest?"…":t.request} <span>{back}</span></button></form><Feedback state={requestState}/></section>}
    {roleStatus==="pending" && <section className="partner-panel partner-status"><Clock3/><h2>{t.pendingRole}</h2><p>{t.requestHint}</p></section>}
    {roleStatus==="suspended" && <section className="partner-panel partner-status is-error"><h2>{t.suspended}</h2></section>}

    {roleStatus==="active" && !store && <section className="partner-panel">
      <div className="partner-panel-heading"><StoreIcon/><div><h2>{t.store}</h2><p>{t.storeHint}</p></div></div>
      <StoreForm locale={locale}/>
    </section>}

    {roleStatus==="active" && store && <section className="partner-panel">
      <div className="partner-store-summary"><div><span className="section-kicker">{store.slug}</span><h2>{store.name_i18n[locale]||store.name_i18n.en}</h2></div><span className={"partner-status-pill status-"+store.status}>{store.status==="active"?t.storeActive:store.status==="suspended"?t.storeSuspended:t.storePending}</span></div>
      <StoreForm locale={locale} store={store}/>
      {store.status!=="active" ? <div className="partner-status"><Clock3/><p>{store.status==="suspended"?t.storeSuspended:t.storePending}</p></div> : <>
        <div className="partner-products-heading"><div><h2>{t.products}</h2><p>{products.length} {locale==="ar"?"منتج":locale==="fr"?"produits":"products"}</p></div><span><PackagePlus/></span></div>
        {categories.length===0 ? <p>{t.noCategories}</p> : <ProductForm locale={locale} storeId={store.id} categories={categories} currencies={currencies} />}
        <div className="partner-product-list">
          {products.length===0 ? <p className="partner-empty">{t.empty}</p> : products.map(product=><ProductCard key={product.id} locale={locale} storeId={store.id} product={product} categories={categories} currencies={currencies}/>)}
        </div>
      </>}
    </section>}
    {roleStatus==="active" && store && <section className="partner-panel">
      <div className="partner-products-heading"><div><h2>{t.orders}</h2><p>{orders.length}</p></div></div>
      {orders.length===0?<p className="partner-empty">{t.emptyOrders}</p>:orders.map(order=><PartnerOrderCard key={order.id} locale={locale} order={order}/>)}
    </section>}
    <footer className="partner-footer">© 2026 Jibli Marketplace · {t.title}</footer>
  </main>;
}

function StoreForm({locale,store}:{locale:Locale;store?:StoreData}) {
  const t=words[locale], actionToUse=store?updateStoreAction:createStoreAction;
  const [state,action,pending]=useActionState(actionToUse,{});
  return <form action={action} className="partner-form store-form">
    <input type="hidden" name="locale" value={locale}/>
    {store && <input type="hidden" name="storeId" value={store.id}/>}
    <h3>{t.name}</h3><LocalizedFields locale={locale} kind="name" entity="store" initial={store?.name_i18n}/>
    <h3>{t.desc}</h3><LocalizedFields locale={locale} kind="description" entity="store" initial={store?.description_i18n}/>
    <label className="partner-field">{t.deliveryFee}<input name="deliveryFee" type="number" min="0" step="0.001" required defaultValue={store?.delivery_fee??0}/><small>{t.feeHint}</small></label>
    <button className="button button-dark" disabled={pending}>{pending?"…":store?t.saveStoreUpdate:t.saveStore}</button>
    <Feedback state={state}/>
  </form>;
}

function ProductForm({locale,storeId,categories,currencies,product}:{locale:Locale;storeId:string;categories:Category[];currencies:Currency[];product?:Product}) {
  const t=words[locale], [state,action,pending]=useActionState(saveProductAction,{});
  return <form action={action} className="partner-form product-form">
    <input type="hidden" name="locale" value={locale}/>
    {product && <input type="hidden" name="productId" value={product.id}/>}
    <h3>{product?t.editProduct:t.addProduct}</h3>
    {product ? <ProductImageManager locale={locale} storeId={storeId} productId={product.id} initialPaths={product.image_paths||[]}/> : <p className="partner-image-save-note">{locale==="ar"?"\u0627\u062D\u0641\u0638 \u0627\u0644\u0645\u0646\u062A\u062C \u0642\u0628\u0644 \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0635\u0648\u0631.":locale==="fr"?"Enregistrez le produit pour activer les images.":"Save the product before adding images."}</p>}
    <LocalizedFields locale={locale} kind="name" initial={product?.name_i18n}/>
    <LocalizedFields locale={locale} kind="description" initial={product?.description_i18n}/>
    <div className="partner-form-grid">
      <label className="partner-field">{t.category}<select name="categoryId" required defaultValue={product?.category_id||""}><option value="" disabled>—</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name_i18n[locale]||category.name_i18n.en||category.slug}</option>)}</select></label>
      <label className="partner-field">{t.price}<input name="price" type="number" min="0" step="0.001" required defaultValue={product?.price??""}/></label>
      <label className="partner-field">{t.currency}<select name="currencyCode" defaultValue={product?.currency_code||"TND"}>{currencies.map(currency=><option key={currency.code} value={currency.code}>{currency.code} · {currency.symbol}</option>)}</select></label>
      <label className="partner-field">{t.stock}<input name="inventoryQty" type="number" min="0" step="1" required defaultValue={product?.inventory_qty??0}/></label>
      {product && <label className="partner-field">{t.status}<select name="status" defaultValue={product.status}><option value="draft">{t.draft}</option><option value="published">{t.published}</option><option value="archived">{t.archived}</option></select></label>}
    </div>
    <div className="partner-form-actions"><button className="button button-dark" disabled={pending}>{pending?"…":t.save}</button><Feedback state={state}/></div>
  </form>;
}

function ProductCard({locale,storeId,product,categories,currencies}:{locale:Locale;storeId:string;product:Product;categories:Category[];currencies:Currency[]}) {
  const t=words[locale];
  return <article className="partner-product-card">
    <div className="partner-product-card-head"><div><h3>{product.name_i18n[locale]||product.name_i18n.en}</h3><span>{formatMoney(product.price,product.currency_code,locale)} · {product.inventory_qty} {t.stock.toLowerCase()}</span></div><span className={"partner-status-pill status-"+product.status}>{t[product.status as "draft"|"published"|"archived"]}</span></div>
    <ProductForm locale={locale} storeId={storeId} product={product} categories={categories} currencies={currencies}/>
  </article>;
}

function PartnerOrderCard({locale,order}:{locale:Locale;order:PartnerOrder}) {
 const t=words[locale],[state,action,pending]=useActionState(updatePartnerOrderStatusAction,{});
 const next=order.status==="pending"?"confirmed":order.status==="confirmed"?"preparing":order.status==="preparing"?"ready_for_pickup":null;
 const label=order.status==="pending"?t.confirmOrder:order.status==="confirmed"?t.prepareOrder:t.readyOrder;
 const address=order.delivery_address||{};
 return <article className="partner-order-card">
  <div className="partner-order-head"><strong>{order.order_number}</strong><span className={"partner-status-pill status-"+order.status}>{(t as Record<string,string>)[order.status]||order.status}</span></div>
  <p>{t.orderCustomer}: {address.fullName||"—"} · {address.phone||"—"}</p><p>{address.addressLine||""}, {address.city||""}</p>
  {order.order_items.map(i=><p key={i.id}>{i.quantity} × {i.product_name_i18n?.[locale]||i.product_name_i18n?.en||"Product"} · {formatMoney(i.line_total,order.currency_code,locale)}</p>)}
  <strong>{t.total}: {formatMoney(order.total,order.currency_code,locale)}</strong>
  {order.assigned_driver_id&&<p>{t.driverAssigned}</p>}
  {next&&<form action={action} className="partner-order-actions"><input type="hidden" name="locale" value={locale}/><input type="hidden" name="orderId" value={order.id}/><button className="button button-dark button-small" name="status" value={next} disabled={pending}>{label}</button>{["pending","confirmed","preparing"].includes(order.status)&&<button className="button button-light button-small" name="status" value="cancelled" disabled={pending}>{t.cancelOrder}</button>}<Feedback state={state}/></form>}
 </article>;
}
