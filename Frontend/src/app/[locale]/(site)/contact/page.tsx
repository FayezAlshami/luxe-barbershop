import { getDictionary } from "@/lib/i18n/get-dictionary";
import { ContactSection } from "@/components/contact/MapEmbed";
import type { Locale } from "@/types";

interface ContactPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ContactPage({ params }: ContactPageProps) {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);

  return (
    <div className="min-h-screen bg-primary-dark">
      {/* Page Hero */}
      <section className="pt-32 pb-20 border-b border-white/10 bg-secondary-dark/30">
        <div className="container-luxury text-center">
          <h1 className="font-heading text-5xl md:text-6xl font-bold text-light mb-4 gold-underline gold-underline-center">
            {dict.contact.title}
          </h1>
          <p className="text-light/60 mt-6 max-w-2xl mx-auto text-lg">
            {dict.contact.subtitle}
          </p>
        </div>
      </section>

      <ContactSection locale={locale as Locale} dict={dict} />
    </div>
  );
}
