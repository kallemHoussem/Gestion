export const supportedLocales = ["ar", "fr", "en"] as const;
export type Locale = (typeof supportedLocales)[number];

export function isLocale(value: string): value is Locale {
  return (supportedLocales as readonly string[]).includes(value);
}

export function formatMoney(amount: number, currency: string, locale: Locale): string {
  if (!Number.isFinite(amount)) throw new TypeError("amount must be finite");
  if (!/^[A-Z]{3}$/.test(currency)) throw new TypeError("currency must be an ISO 4217 code");
  return new Intl.NumberFormat(locale === "ar" ? "ar-TN" : locale === "fr" ? "fr-TN" : "en-TN", {
    style: "currency",
    currency,
    minimumFractionDigits: currency === "TND" ? 3 : undefined,
    maximumFractionDigits: currency === "TND" ? 3 : undefined
  }).format(amount);
}

export const copy = {
  ar: {
    brand: "جيبلي",
    tagline: "السوق متاعك، الكل في بلاصة وحدة",
    search: "شنوّة تحب تلقى اليوم؟",
    categories: "اكتشف الأصناف",
    featured: "اختيارات ليك",
    stores: "متاجر قريبة منك",
    how: "كيفاش يخدم جيبلي؟",
    step1: "اكتشف المنتجات والمتاجر",
    step2: "اطلب بسهولة وبأمان",
    step3: "تابع طلبك حتى يوصلك",
    partner: "عندك مشروع؟ انضمّ لشركائنا",
    login: "دخول",
    join: "ابدأ توّا",
    all: "الكل",
    food: "مأكولات",
    fashion: "لبسة",
    home: "دار وديكور",
    beauty: "جمال",
    electronics: "إلكترونيات"
  },
  fr: {
    brand: "Jibli",
    tagline: "Votre marketplace, tout au même endroit",
    search: "Que recherchez-vous aujourd'hui ?",
    categories: "Explorer les catégories",
    featured: "Sélection pour vous",
    stores: "Boutiques près de vous",
    how: "Comment fonctionne Jibli ?",
    step1: "Découvrez produits et boutiques",
    step2: "Commandez simplement et en sécurité",
    step3: "Suivez votre commande jusqu'à livraison",
    partner: "Vous avez un commerce ? Rejoignez-nous",
    login: "Connexion",
    join: "Commencer",
    all: "Tout",
    food: "Alimentation",
    fashion: "Mode",
    home: "Maison",
    beauty: "Beauté",
    electronics: "Électronique"
  },
  en: {
    brand: "Jibli",
    tagline: "Your marketplace, all in one place",
    search: "What are you looking for today?",
    categories: "Explore categories",
    featured: "Picked for you",
    stores: "Stores near you",
    how: "How Jibli works",
    step1: "Discover products and stores",
    step2: "Order easily and securely",
    step3: "Track your order to your door",
    partner: "Own a business? Become a partner",
    login: "Log in",
    join: "Get started",
    all: "All",
    food: "Food",
    fashion: "Fashion",
    home: "Home",
    beauty: "Beauty",
    electronics: "Electronics"
  }
} as const;
