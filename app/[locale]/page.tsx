import { notFound } from "next/navigation";
import { isLocale } from "@/lib/marketplace";
import { getCatalog } from "@/lib/catalog";
import { MarketplaceHome } from "./marketplace-home";

export default async function Page({params}:{params:Promise<{locale:string}>}) {
  const {locale:rawLocale}=await params;
  if(!isLocale(rawLocale)) notFound();
  const {products,isDemo}=await getCatalog(rawLocale);
  return <MarketplaceHome locale={rawLocale} initialProducts={products} isDemo={isDemo}/>;
}