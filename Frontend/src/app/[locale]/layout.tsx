import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchPublicSiteSettings,
  siteBrandWordmark,
  siteFaviconIcons,
} from "@/lib/api/site-settings";
import { isRTL, locales } from "@/lib/i18n/config";
import type { Locale } from "@/types";

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  const titles: Record<Locale, string> = {
    en: "LUXE Barber — Premium Barbershop",
    ar: "LUXE Barber — صالون حلاقة فاخر",
    fr: "LUXE Barber — Barbershop Premium",
    nl: "LUXE Barber — Premium Barbershop",
    tr: "LUXE Barber — Premium Berber",
  };

  const descriptions: Record<Locale, string> = {
    en: "Premium barbershop experience in the Netherlands. Expert barbers, luxury atmosphere, and results that speak for themselves. Locations in Maarssen, Dordrecht, and Breukelen.",
    ar: "تجربة صالون حلاقة فاخر في هولندا. حلاقون محترفون وأجواء فاخرة ونتائج تتحدث عن نفسها. فروعنا في مارسن ودوردريخت وبروكيلين.",
    fr: "Expérience barbershop premium aux Pays-Bas. Des barbiers experts, une atmosphère luxueuse et des résultats qui parlent d'eux-mêmes. Présent à Maarssen, Dordrecht et Breukelen.",
    nl: "Premium barbershop ervaring in Nederland. Deskundige barbiers, een luxe sfeer en resultaten die voor zich spreken. Vestigingen in Maarssen, Dordrecht en Breukelen.",
    tr: "Hollanda'da premium berber deneyimi. Uzman berberler, lüks atmosfer ve kendini kanıtlayan sonuçlar. Maarssen, Dordrecht ve Breukelen'de hizmetinizde.",
  };

  const openGraphLocales: Record<Locale, string> = {
    en: "en_GB",
    ar: "ar",
    fr: "fr_FR",
    nl: "nl_NL",
    tr: "tr_TR",
  };

  const validLocale = locales.includes(locale as Locale)
    ? (locale as Locale)
    : "en";

  const siteSettings = await fetchPublicSiteSettings();
  const brand = siteBrandWordmark(siteSettings);

  return {
    title: titles[validLocale].replace("LUXE", brand),
    description: descriptions[validLocale],
    icons: siteFaviconIcons(siteSettings),
    openGraph: {
      title: titles[validLocale].replace("LUXE", brand),
      description: descriptions[validLocale],
      locale: openGraphLocales[validLocale],
      siteName: `${brand} Barber`,
      type: "website",
    },
  };
}

/** Wraps all `[locale]` routes. Marketing pages use `(site)/layout`; admin uses only this minimal shell */
export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!locales.includes(locale as Locale)) {
    notFound();
  }

  const validLocale = locale as Locale;
  const dir = isRTL(validLocale) ? "rtl" : "ltr";

  return (
    <div
      dir={dir}
      lang={validLocale}
      className={`min-h-screen bg-primary-dark ${isRTL(validLocale) ? "font-arabic" : ""}`}
    >
      {children}
    </div>
  );
}
