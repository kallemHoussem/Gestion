import { redirect } from "next/navigation";
import { isLocale } from "@/lib/marketplace";
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
 const { locale } = await params;
 if (!isLocale(locale)) redirect("/ar");
 return <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>{children}</div>;
}