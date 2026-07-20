"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, X } from "lucide-react";
import type { AppointmentCreatedPayload } from "@/lib/admin/use-admin-appointment-ws";

type AdminBookingToastProps = {
  payload: AppointmentCreatedPayload | null;
  appointmentsHref: string;
  title: string;
  body: string;
  viewAppointmentsLabel: string;
  dismissLabel: string;
  rtl: boolean;
  onDismiss: () => void;
};

export function AdminBookingToast({
  payload,
  appointmentsHref,
  title,
  body,
  viewAppointmentsLabel,
  dismissLabel,
  rtl,
  onDismiss,
}: AdminBookingToastProps) {
  return (
    <AnimatePresence>
      {payload ? (
        <motion.div
          key={payload.id}
          role="alert"
          aria-live="polite"
          initial={{ opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className={`pointer-events-auto fixed z-[200] w-[min(100vw-1.5rem,22rem)] ${
            rtl ? "bottom-6 left-4 sm:left-6" : "bottom-6 right-4 sm:right-6"
          }`}
        >
          <div
            className={`relative overflow-hidden rounded-lg border border-gold/35 bg-gradient-to-br from-[#141210] via-[#0d0d0d] to-[#0a0a0a] shadow-[0_8px_40px_rgba(0,0,0,0.55),0_0_0_1px_rgba(198,167,106,0.12),inset_0_1px_0_rgba(198,167,106,0.08)] ${rtl ? "text-end" : ""}`}
          >
            <div
              className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gold/[0.07] blur-2xl"
              aria-hidden
            />
            <div
              className={`flex items-start gap-3 p-4 ${rtl ? "flex-row-reverse" : ""}`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold shadow-[0_0_20px_rgba(198,167,106,0.15)]">
                <Bell className="h-5 w-5" strokeWidth={2} aria-hidden />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="font-heading text-sm font-semibold tracking-wide text-gold">
                  {title}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-light/75">{body}</p>
                <div
                  className={`mt-3 flex flex-wrap items-center gap-2 ${rtl ? "flex-row-reverse justify-end" : ""}`}
                >
                  <Link
                    href={appointmentsHref}
                    onClick={onDismiss}
                    className="inline-flex items-center justify-center rounded-sm border border-gold/50 bg-gold/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gold transition hover:bg-gold/25"
                  >
                    {viewAppointmentsLabel}
                  </Link>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismiss}
                className="-m-1 shrink-0 rounded p-1.5 text-light/45 transition hover:bg-white/5 hover:text-light"
                aria-label={dismissLabel}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
