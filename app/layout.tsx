import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jibli — Marketplace",
  description: "اكتشف المتاجر والمنتجات واطلب بسهولة مع جيبلي"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar"><body>{children}</body></html>;
}
