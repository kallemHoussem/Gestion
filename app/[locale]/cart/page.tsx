import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {isLocale,type Locale} from "@/lib/marketplace";
import {CartDashboard} from "./cart-dashboard";
type I18n=Record<string,string>;
type StoreJoin={id:string;slug:string;name_i18n:I18n;status:string;delivery_fee:number};
type ProductJoin={id:string;store_id:string;name_i18n:I18n;price:number|string;currency_code:string;image_paths:string[]|null;inventory_qty:number;status:string;stores:StoreJoin|StoreJoin[]|null};
type CartRow={id:string;product_id:string;quantity:number;products:ProductJoin|ProductJoin[]|null};
type CartItem={id:string;productId:string;quantity:number;inventory:number;price:number;currencyCode:string;name:string;imageUrl:string|null;storeId:string;storeName:string;storeSlug:string;deliveryFee:number};
type CartGroup={storeId:string;storeName:string;storeSlug:string;deliveryFee:number;items:CartItem[]};
export default async function CartPage({params}:{params:Promise<{locale:string}>}){
 const {locale:raw}=await params;if(!isLocale(raw))redirect("/ar");const locale:Locale=raw,s=await createClient();
 if(!s)redirect("/"+locale+"/login");const {data:{user}}=await s.auth.getUser();if(!user)redirect("/"+locale+"/login?next="+encodeURIComponent("/"+locale+"/cart"));
 const {data}=await s.from("cart_items").select("id,product_id,quantity,products(id,store_id,name_i18n,price,currency_code,image_paths,inventory_qty,status,stores(id,slug,name_i18n,status,delivery_fee))").eq("user_id",user.id).order("created_at",{ascending:false});
 const rows=(data??[]) as unknown as CartRow[],groups=new Map<string,CartGroup>(),unavailable:{id:string}[]=[];
 for(const row of rows){
  const product=Array.isArray(row.products)?row.products[0]:row.products;
  const store=product?(Array.isArray(product.stores)?product.stores[0]:product.stores):null;
  if(!product||!store||store.status!=="active"||product.status!=="published"){unavailable.push({id:row.id});continue;}
  const storeName=store.name_i18n?.[locale]||store.name_i18n?.en||store.slug,path=product.image_paths?.[0];
  const imageUrl=typeof path==="string"?s.storage.from("marketplace-product-images").getPublicUrl(path).data.publicUrl:null;
  const item:CartItem={id:row.id,productId:product.id,quantity:row.quantity,inventory:product.inventory_qty,price:Number(product.price),currencyCode:product.currency_code,name:product.name_i18n?.[locale]||product.name_i18n?.en||"Product",imageUrl,storeId:store.id,storeName,storeSlug:store.slug,deliveryFee:Number(store.delivery_fee)};
  let group=groups.get(store.id);if(!group){group={storeId:store.id,storeName,storeSlug:store.slug,deliveryFee:Number(store.delivery_fee),items:[]};groups.set(store.id,group);}group.items.push(item);
 }
 const grouped=[...groups.values()],keys=Object.fromEntries(grouped.map(g=>[g.storeId,crypto.randomUUID()]));
 return <main className="cart-shell"><header className="partner-header"><a href={"/"+locale}>← Jibli</a><span className="partner-mark">ج</span></header><div className="cart-heading"><span className="section-kicker">JIBLI · CART</span><h1>{locale==="ar"?"سلة المشتريات":locale==="fr"?"Votre panier":"Your cart"}</h1></div><CartDashboard locale={locale} groups={grouped} unavailable={unavailable} keys={keys}/></main>;
}
