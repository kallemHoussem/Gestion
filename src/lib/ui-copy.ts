import type { Locale } from "@/lib/marketplace";
export const uiCopy: Record<Locale,{
 hero:string;search:string;safe:string;delivery:string;local:string;empty:string;unit:string;
 how:string;partner:string;join:string;demo:string;explore:string;
}> = {
 ar:{
  hero:"اكتشف منتجات مختارة من متاجر محلية، اطلب في دقائق وتابع التوصيل خطوة بخطوة.",
  search:"فتّش",safe:"طلب آمن",delivery:"توصيل للدار",local:"متاجر محلية",
  empty:"ما لقيناش نتائج. جرّب كلمة أخرى.",unit:"للقطعة",
  how:"من أوّل اكتشاف حتى توصلك طلبيتك، كل شيء واضح وساهل.",
  partner:"خلّي منتجاتك توصل لحرفاء جدد. التسجيل للشركاء ينطلق قريباً.",
  join:"سجّل اهتمامك",demo:"معاينة تصميم — المنتجات المعروضة أمثلة توضيحية وليست عروض بيع فعلية بعد.",explore:"اكتشف الكل"
 },
 fr:{
  hero:"Découvrez des produits choisis auprès de boutiques locales. Commandez en quelques minutes et suivez votre livraison.",
  search:"Rechercher",safe:"Commande sécurisée",delivery:"Livraison à domicile",local:"Boutiques locales",
  empty:"Aucun résultat. Essayez un autre terme.",unit:"par pièce",
  how:"De la découverte à la livraison, chaque étape reste simple et transparente.",
  partner:"Faites découvrir vos produits à de nouveaux clients. Les inscriptions partenaires ouvrent bientôt.",
  join:"Rejoindre la liste",demo:"Aperçu — ces produits sont des exemples de démonstration, pas des offres réelles.",explore:"Tout découvrir"
 },
 en:{
  hero:"Discover handpicked products from local shops, order in minutes and follow your delivery every step of the way.",
  search:"Search",safe:"Secure ordering",delivery:"Home delivery",local:"Local shops",
  empty:"No results found. Try another search.",unit:"each",
  how:"From discovery to delivery, every step stays simple and transparent.",
  partner:"Put your products in front of new customers. Partner registration is opening soon.",
  join:"Join the waitlist",demo:"Design preview — these sample products are illustrative, not live offers.",explore:"Explore all"
 }
};