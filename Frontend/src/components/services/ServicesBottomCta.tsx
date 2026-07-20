"use client";

import { useEffect, useState } from "react";
import { getInstanceBranch } from "@/lib/branch-instance";
import { resolveInstanceFooterContact } from "@/lib/branch-contact";
import {
  fetchPublicSiteSettingsClient,
  SITE_SETTINGS_UPDATED_EVENT,
  type SiteSettings,
} from "@/lib/api/site-settings";
import { isRTL, localeTags } from "@/lib/i18n/config";
import { buildDirectWhatsAppUrl } from "@/lib/whatsapp";
import type { Locale } from "@/types";

type Props = {
  locale: Locale;
  title: string;
  subtitle: string;
  bookLabel: string;
};

/**
 * Bottom services CTA: isolated dir/lang + Arabic-safe fonts so copy from i18n
 * renders correctly (Latin punctuation is not flipped when locale is LTR, etc.).
 */
export function ServicesBottomCta({ locale, title, subtitle, bookLabel }: Props) {
  const rtl = isRTL(locale);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    void fetchPublicSiteSettingsClient().then(setSiteSettings);
    const onUp = (ev: Event) => {
      const ce = ev as CustomEvent<SiteSettings>;
      if (ce.detail) setSiteSettings(ce.detail);
      else void fetchPublicSiteSettingsClient().then(setSiteSettings);
    };
    window.addEventListener(SITE_SETTINGS_UPDATED_EVENT, onUp as EventListener);
    return () =>
      window.removeEventListener(SITE_SETTINGS_UPDATED_EVENT, onUp as EventListener);
  }, []);

  const wa = resolveInstanceFooterContact(siteSettings, getInstanceBranch()).whatsappNumber;

  return (
    <section
      className="border-t border-white/10 bg-secondary-dark/20 py-20"
      dir={rtl ? "rtl" : "ltr"}
      lang={localeTags[locale]}
    >
      <div className="container-luxury text-center">
        <h2
          className={`mb-4 text-3xl font-bold text-light md:text-4xl ${
            rtl ? "font-arabic" : "font-heading"
          }`}
        >
          {title}
        </h2>
        <p
          className={`mx-auto mb-8 max-w-lg text-light/60 ${
            rtl ? "font-arabic leading-relaxed" : ""
          }`}
        >
          {subtitle}
        </p>
        <a
          href={buildDirectWhatsAppUrl(wa)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-gold px-10 py-4 text-sm font-semibold uppercase tracking-wider text-primary-dark transition-all duration-300 gold-glow hover:bg-gold-light"
        >
          {bookLabel}
        </a>
      </div>
    </section>
  );
}
