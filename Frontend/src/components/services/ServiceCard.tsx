"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Clock, Star, ArrowUpRight } from "lucide-react";
import { ServiceBookingChoiceModal } from "@/components/booking/ServiceBookingChoiceModal";
import { getInstanceBranch } from "@/lib/branch-instance";
import { resolveInstanceFooterContact } from "@/lib/branch-contact";
import { bookingUrlWithService } from "@/lib/booking/deep-link";
import {
  fetchPublicSiteSettingsClient,
  SITE_SETTINGS_UPDATED_EVENT,
  type SiteSettings,
} from "@/lib/api/site-settings";
import { buildServiceInquiryWhatsAppUrl } from "@/lib/whatsapp";
import type { Locale, Dictionary, Service } from "@/types";

interface ServiceCardProps {
  service: Service;
  locale: Locale;
  dict: Dictionary;
  index: number;
}

const POPULAR_LABELS: Record<Locale, string> = {
  en: "Popular",
  ar: "الأكثر طلبًا",
  fr: "Populaire",
  nl: "Populair",
  tr: "Popüler",
};

export function ServiceCard({ service, locale, dict, index }: ServiceCardProps) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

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

  const whatsappNumber = resolveInstanceFooterContact(
    siteSettings,
    getInstanceBranch(),
  ).whatsappNumber;

  const handleEnter = useCallback(() => setHovered(true), []);
  const handleLeave = useCallback(() => setHovered(false), []);

  function handleBookWebsite() {
    setModalOpen(false);
    router.push(bookingUrlWithService(locale, service.id));
  }

  function handleBookWhatsApp() {
    const url = buildServiceInquiryWhatsAppUrl(
      locale,
      service,
      dict.services.minutes,
      whatsappNumber,
    );
    setModalOpen(false);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <ServiceBookingChoiceModal
        open={modalOpen}
        service={service}
        locale={locale}
        copy={dict.booking}
        minutesLabel={dict.services.minutes}
        onClose={() => setModalOpen(false)}
        onBookWebsite={handleBookWebsite}
        onBookWhatsApp={handleBookWhatsApp}
      />

      <motion.div
        ref={cardRef}
        className="flex flex-col overflow-hidden cursor-default"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{
          duration: 0.7,
          delay: (index % 3) * 0.12,
          ease: [0.22, 1, 0.36, 1],
        }}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        animate={{
          y: hovered ? -8 : 0,
          scale: hovered ? 1.02 : 1,
        }}
        style={{
          transition: "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)",
          boxShadow: hovered
            ? service.popular
              ? "0 28px 60px rgba(0,0,0,0.55), 0 0 0 1.5px #c6a76a, 0 0 40px rgba(198,167,106,0.18)"
              : "0 28px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(198,167,106,0.4), 0 0 30px rgba(198,167,106,0.1)"
            : service.popular
              ? "0 8px 30px rgba(0,0,0,0.4), 0 0 0 1px rgba(198,167,106,0.35)"
              : "0 4px 20px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.06)",
        }}
      >
        {/* ── Image zone (top ~45%) ───────────────────────────────── */}
        <div className="relative h-48 sm:h-52 overflow-hidden shrink-0 bg-secondary-dark">
          {service.image && (
            <>
              <div
                className="absolute inset-[-8%] transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: hovered ? "scale(1.08)" : "scale(1)" }}
              >
                <Image
                  src={service.image}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 33vw"
                  aria-hidden
                  unoptimized={
                    !service.image.includes("images.unsplash.com") &&
                    !service.image.includes("plus.unsplash.com")
                  }
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0a0a0a]/60 pointer-events-none" />
              <div
                className="absolute inset-0 transition-opacity duration-700 pointer-events-none"
                style={{
                  opacity: hovered ? 0.2 : 0,
                  background:
                    "radial-gradient(ellipse at center, rgba(198,167,106,0.18) 0%, transparent 70%)",
                }}
              />
            </>
          )}

          {service.popular && (
            <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-gold text-primary-dark text-[9px] font-bold uppercase tracking-[0.15em] px-2.5 py-1.5">
              <Star className="w-2 h-2" fill="currentColor" />
              {POPULAR_LABELS[locale]}
            </div>
          )}
        </div>

        <div className="flex flex-col flex-1 px-7 pt-6 pb-6 bg-[#0a0a0a] border-t border-white/[0.06]">
          <div className="mb-5">
            <div
              className="h-px bg-gold mb-5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: hovered ? 56 : 28 }}
            />

            <h3
              className="font-heading text-xl font-bold mb-2.5 transition-colors duration-400"
              style={{ color: hovered ? "#c6a76a" : "#f4f4f4" }}
            >
              {service.name[locale]}
            </h3>

            <p className="text-light/65 text-sm leading-relaxed">
              {service.description[locale]}
            </p>
          </div>

          <div className="h-px bg-white/8 mb-5" />

          <div className="flex items-end justify-between mb-5">
            <div>
              <span className="text-light/35 text-[10px] uppercase tracking-widest block mb-0.5">
                {dict.admin.servicesAdmin.price}
              </span>
              <span
                className="font-heading font-bold text-gold transition-all duration-400 leading-none"
                style={{ fontSize: hovered ? "2.2rem" : "1.9rem" }}
              >
                {service.currency}{service.price}
              </span>
            </div>

            <span
              className="flex items-center gap-1.5 text-light/40 text-xs border border-white/10 px-3 py-1.5 transition-colors duration-400"
              style={{ borderColor: hovered ? "rgba(198,167,106,0.25)" : undefined }}
            >
              <Clock className="w-3 h-3" />
              {service.duration} {dict.services.minutes}
            </span>
          </div>

          <button
            type="button"
            className="group/btn relative block w-full overflow-hidden mt-auto"
            onClick={(e) => {
              e.stopPropagation();
              setModalOpen(true);
            }}
          >
            <div
              className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                background: "linear-gradient(90deg, #c6a76a, #d4b882)",
                transform: hovered ? "translateX(0%)" : "translateX(-101%)",
              }}
            />
            <div
              className="relative z-10 flex items-center justify-center gap-2 w-full py-3 text-xs font-semibold tracking-[0.18em] uppercase transition-colors duration-300"
              style={{
                border: "1px solid",
                borderColor: hovered ? "#c6a76a" : "rgba(198,167,106,0.45)",
                color: hovered ? "#0f0f0f" : "#c6a76a",
              }}
            >
              {dict.services.bookButton}
              <ArrowUpRight
                className="w-3.5 h-3.5 transition-transform duration-300"
                style={{ transform: hovered ? "translate(2px,-2px)" : "translate(0,0)" }}
              />
            </div>
          </button>
        </div>
      </motion.div>
    </>
  );
}
