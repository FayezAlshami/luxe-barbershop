"use client";

import { useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarDays, MessageCircle, X, Clock } from "lucide-react";
import type { SiteText, Service } from "@/types";

type Props = {
  open: boolean;
  service: Service | null;
  copy: SiteText["booking"];
  minutesLabel: string;
  onClose: () => void;
  onBookWebsite: () => void;
  onBookWhatsApp: () => void;
};

export function ServiceBookingChoiceModal({
  open,
  service,
  copy,
  minutesLabel,
  onClose,
  onBookWebsite,
  onBookWhatsApp,
}: Props) {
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

  const serviceName = service.name;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-choice-title"
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-gold/25 bg-[#101010] shadow-[0_32px_80px_rgba(0,0,0,0.65)]"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-light/40 transition hover:bg-white/5 hover:text-light"
              aria-label={copy.bookChoiceClose}
            >
              <X className="h-4 w-4" />
            </button>

            <div className="border-b border-white/8 px-6 pb-5 pt-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold/70">
                {copy.bookChoiceTitle}
              </p>
              <h2
                id="booking-choice-title"
                className="mt-2 font-heading text-2xl font-bold text-light"
              >
                {serviceName}
              </h2>
              <p className="mt-2 text-sm text-light/55">{copy.bookChoiceSubtitle}</p>
              <div className="mt-4 flex items-center gap-2 text-xs text-light/45">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {service.duration} {minutesLabel}
                </span>
                <span className="text-light/25">·</span>
                <span className="text-gold/90">
                  {service.currency}
                  {service.price}
                </span>
              </div>
            </div>

            <div className="space-y-3 p-6">
              <button
                type="button"
                onClick={onBookWebsite}
                className="flex w-full items-center gap-4 rounded-xl border border-gold/30 bg-gold/10 px-4 py-4 text-left transition hover:border-gold/50 hover:bg-gold/15"
              >
                <CalendarDays className="h-5 w-5 shrink-0 text-gold" />
                <span>
                  <span className="block text-sm font-semibold text-light">
                    {copy.bookViaWebsite}
                  </span>
                  <span className="mt-0.5 block text-xs text-light/45">
                    {copy.bookViaWebsiteHint}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={onBookWhatsApp}
                className="flex w-full items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-left transition hover:border-emerald-500/30 hover:bg-emerald-500/5"
              >
                <MessageCircle className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>
                  <span className="block text-sm font-semibold text-light">
                    {copy.bookViaWhatsApp}
                  </span>
                  <span className="mt-0.5 block text-xs text-light/45">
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
