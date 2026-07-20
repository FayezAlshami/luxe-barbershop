import { notFound } from "next/navigation";
import { locales } from "@/lib/i18n/config";
import type { Locale } from "@/types";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CinematicIntro } from "@/components/layout/CinematicIntro";
import { FloatingBookButton } from "@/components/layout/FloatingBookButton";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { fetchPublicSiteSettings } from "@/lib/api/site-settings";

interface SiteLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

/** Public marketing pages only — admin under `[locale]/admin` uses the parent layout without this shell */
export default async function SiteLayout({ children, params }: SiteLayoutProps) {
  const { locale } = await params;

  if (!locales.includes(locale as Locale)) {
    notFound();
  }

  const validLocale = locale as Locale;
  const [dict, siteSettings] = await Promise.all([
    getDictionary(validLocale),
    fetchPublicSiteSettings(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <CinematicIntro siteSettings={siteSettings} />
      <Header locale={validLocale} dict={dict} siteSettings={siteSettings} />
      <main className="flex-1">{children}</main>
      <Footer locale={validLocale} dict={dict} siteSettings={siteSettings} />
      <FloatingBookButton dict={dict} locale={validLocale} />
    </div>
  );
}
