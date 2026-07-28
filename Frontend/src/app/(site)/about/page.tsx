import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";
import { AboutPage } from "@/components/about/AboutPage";

export default async function AboutRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);
  return <AboutPage dict={dict} locale={locale as Locale} />;
}
