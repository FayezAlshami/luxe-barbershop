import { services as staticServices } from "@/lib/data/services";
import { fetchPublicServices } from "@/lib/api/services-public";
import { ServiceCard } from "@/components/services/ServiceCard";
import { ServicesBottomCta } from "@/components/services/ServicesBottomCta";
import { siteText } from "@/lib/site-text";

export default async function ServicesPage() {
  const apiServices = await fetchPublicServices();
  const services =
    apiServices && apiServices.length > 0 ? apiServices : staticServices;

  const categories = [
    { key: "haircuts" as const, label: siteText.services.categories.haircuts },
    { key: "beard" as const, label: siteText.services.categories.beard },
    { key: "packages" as const, label: siteText.services.categories.packages },
  ];

  return (
    <div className="min-h-screen bg-primary-dark">
      <section className="pt-32 pb-20 border-b border-white/10 bg-secondary-dark/30">
        <div className="container-luxury text-center">
          <h1 className="font-heading text-5xl md:text-6xl font-bold text-light mb-4">
            {siteText.services.title}
          </h1>
          <p className="text-light/60 mt-6 max-w-2xl mx-auto text-lg">
            {siteText.services.subtitle}
          </p>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-luxury">
          {categories.map((category) => {
            const categoryServices = services.filter((s) => s.category === category.key);
            if (categoryServices.length === 0) return null;

            return (
              <div key={category.key} className="mb-20 last:mb-0">
                <div className="flex items-center gap-6 mb-10">
                  <div className="h-px flex-1 bg-gradient-to-r from-gold/50 to-transparent" />
                  <h2 className="font-heading text-2xl font-bold text-gold uppercase tracking-widest whitespace-nowrap">
                    {category.label}
                  </h2>
                  <div className="h-px flex-1 bg-gradient-to-l from-gold/50 to-transparent" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {categoryServices.map((service, i) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      servicesCopy={siteText.services}
                      booking={siteText.booking}
                      index={i}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <ServicesBottomCta
        title={siteText.services.ctaTitle}
        subtitle={siteText.services.ctaSubtitle}
        bookLabel={siteText.nav.bookNow}
      />
    </div>
  );
}
