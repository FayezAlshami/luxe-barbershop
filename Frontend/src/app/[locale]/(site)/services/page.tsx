import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { locales } from "@/lib/i18n/config";
import { services as staticServices } from "@/lib/data/services";
import { fetchPublicServices } from "@/lib/api/services-public";
import { ServiceCard } from "@/components/services/ServiceCard";
import { ServicesBottomCta } from "@/components/services/ServicesBottomCta";
import type { Locale } from "@/types";

interface ServicesPageProps {
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function ServicesPage({ params }: ServicesPageProps) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();

  const dict = await getDictionary(locale as Locale);
  const validLocale = locale as Locale;

  const apiServices = await fetchPublicServices();
  const services =
    apiServices && apiServices.length > 0 ? apiServices : staticServices;

  const categories = [
    { key: "haircuts" as const, label: dict.services.categories.haircuts },
    { key: "beard" as const, label: dict.services.categories.beard },
    { key: "packages" as const, label: dict.services.categories.packages },
  ];

  return (
    <div className="min-h-screen bg-primary-dark">
      {/* Page Hero */}
      <section className="pt-32 pb-20 border-b border-white/10 bg-secondary-dark/30">
        <div className="container-luxury text-center">
          <h1 className="font-heading text-5xl md:text-6xl font-bold text-light mb-4 gold-underline gold-underline-center">
            {dict.services.title}
          </h1>
          <p className="text-light/60 mt-6 max-w-2xl mx-auto text-lg">
            {dict.services.subtitle}
          </p>
        </div>
      </section>

      {/* Services by Category */}
      <section className="section-padding">
        <div className="container-luxury">
          {categories.map((category) => {
            const categoryServices = services.filter((s) => s.category === category.key);
            if (categoryServices.length === 0) return null;

            return (
              <div key={category.key} className="mb-20 last:mb-0">
                {/* Category Header */}
                <div className="flex items-center gap-6 mb-10">
                  <div className="h-px flex-1 bg-gradient-to-r from-gold/50 to-transparent" />
                  <h2 className="font-heading text-2xl font-bold text-gold uppercase tracking-widest whitespace-nowrap">
                    {category.label}
                  </h2>
                  <div className="h-px flex-1 bg-gradient-to-l from-gold/50 to-transparent" />
                </div>

                {/* Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {categoryServices.map((service, i) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      locale={validLocale}
                      dict={dict}
                      index={i}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA — client island sets dir/lang/fonts so i18n strings match locale */}
      <ServicesBottomCta
        locale={validLocale}
        title={dict.services.ctaTitle}
        subtitle={dict.services.ctaSubtitle}
        bookLabel={dict.nav.bookNow}
      />
    </div>
  );
}
