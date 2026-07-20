"use client";

import { useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarDays, MessageCircle, X, Clock } from "lucide-react";
import { isRTL, localeTags } from "@/lib/i18n/config";
import type { Dictionary, Locale, Service } from "@/types";

type Props = {
  open: boolean;
  service: Service | null;
  locale: Locale;
  copy: Dictionary["booking"];
  minutesLabel: string;
  onClose: () => void;
  onBookWebsite: () => void;
  onBookWhatsApp: () => void;
};

export function ServiceBookingChoiceModal({
  open,
  service,
  locale,
  copy,
  minutesLabel,
  onClose,
  onBookWebsite,
  onBookWhatsApp,
}: Props) {
  const rtl = isRTL(locale);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return;
    document.addEventListener("keydown", handleKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prev;
    };
  }, [open, handleKeyDown]);

  if (!service) return null;

  const serviceName = service.name[locale];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
            aria-label={copy.bookChoiceClose}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-booking-choice-title"
            dir={rtl ? "rtl" : "ltr"}
            lang={localeTags[locale]}
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md border border-gold/35 bg-gradient-to-b from-secondary-dark to-primary-dark p-6 shadow-[0_0_60px_rgba(198,167,106,0.12)] sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              className={`absolute top-4 rounded-lg p-2 text-light/45 transition hover:bg-white/5 hover:text-gold ${rtl ? "left-4" : "right-4"}`}
              aria-label={copy.bookChoiceClose}
            >
              <X className="h-5 w-5" />
            </button>

            <h2
              id="service-booking-choice-title"
              className={`font-heading text-xl font-bold text-light pe-10 ${rtl ? "text-end" : "text-start"}`}
            >
              {copy.bookChoiceTitle}
            </h2>
            <p
              className={`mt-2 text-sm leading-relaxed text-light/55 ${rtl ? "text-end" : "text-start"}`}
            >
              {copy.bookChoiceSubtitle}
            </p>

            <div className="mt-5 border border-gold/20 bg-primary-dark/60 p-4">
              <p className="font-heading text-lg font-bold text-gold">{serviceName}</p>
              <div
                className={`mt-2 flex flex-wrap items-center gap-3 text-sm text-light/55 ${rtl ? "justify-end" : ""}`}
              >
                <span className="font-semibold tabular-nums text-gold/90">
                  {service.currency}
                  {service.price}
                </span>
                <span className="text-light/25">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {service.duration} {minutesLabel}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={onBookWebsite}
                className="group flex w-full items-center gap-4 border border-gold/50 bg-gold/15 p-4 text-start transition hover:bg-gold/25"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold">
                  <CalendarDays className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-gold">
                    {copy.bookViaWebsite}
                  </span>
                  <span className="mt-0.5 block text-xs text-light/50">
                    {copy.bookViaWebsiteHint}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={onBookWhatsApp}
                className="group flex w-full items-center gap-4 border border-white/12 bg-white/[0.03] p-4 text-start transition hover:border-gold/30 hover:bg-white/[0.05]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-emerald-400/90">
                  <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-light">
                    {copy.bookViaWhatsApp}
                  </span>
                  <span className="mt-0.5 block text-xs text-light/50">
                    {copy.bookViaWhatsAppHint}
                  </span>
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
