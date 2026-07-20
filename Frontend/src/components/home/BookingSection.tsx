"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock,
  Check,
  MessageCircle,
  ChevronRight,
  ChevronLeft,
  Scissors,
  CalendarDays,
  Timer,
  BadgeDollarSign,
  Sparkles,
} from "lucide-react";
import { services as staticServices } from "@/lib/data/services";
import { isRTL, localeTags } from "@/lib/i18n/config";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { fetchPublicServicesClient } from "@/lib/api/services-public";
import {
  fetchBookingAvailability,
  fetchNearestSlot,
  createPublicBooking,
  fetchPublicClosedDays,
  type AvailabilityMap,
} from "@/lib/api/booking-public";
import { BOOKING_SERVICE_PARAM } from "@/lib/booking/deep-link";
import {
  scrollToTarget,
  shouldAnimateBookingHighlight,
} from "@/lib/scroll/scroll-to-target";
import { BookingSuccessModal } from "@/components/booking/BookingSuccessModal";
import type { Locale, Dictionary, Service } from "@/types";

interface BookingSectionProps {
  locale: Locale;
  dict: Dictionary;
  /** From SSR — skips client catalog fetch when defined. */
  initialServices?: Service[] | null;
}

function catalogFromApi(api: Service[] | null | undefined): {
  list: Service[];
  failed: boolean;
} | null {
  if (api === undefined) return null;
  if (api === null) return { list: staticServices, failed: true };
  if (api.length > 0) return { list: api, failed: false };
  return { list: staticServices, failed: true };
}

function tpl(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ""));
}

function formatLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoLocalDate(value: string): Date | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function getDateOptions(
  locale: Locale,
  closedDates: Set<string> = new Set(),
  availability: AvailabilityMap = {},
): { value: string; label: string }[] {
  const dates: { value: string; label: string }[] = [];
  const today = new Date();
  for (let i = 1; dates.length < 8 && i <= 60; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const value = formatLocalIsoDate(date);
    if (closedDates.has(value)) continue;
    const daySlots = availability[value];
    if (daySlots !== undefined && !Object.values(daySlots).some(Boolean)) {
      continue;
    }
    const label = date.toLocaleDateString(localeTags[locale], {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    dates.push({ value, label });
  }
  return dates;
}

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];

const stepVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? 48 : -48,
    clipPath: dir > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)",
  }),
  center: {
    opacity: 1,
    x: 0,
    clipPath: "inset(0 0% 0 0%)",
    transition: { duration: 0.65, ease },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? -48 : 48,
    transition: { duration: 0.4, ease: [0.76, 0, 0.24, 1] as [number, number, number, number] },
  }),
};

export function BookingSection({
  locale,
  dict,
  initialServices,
}: BookingSectionProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCatalog = catalogFromApi(initialServices);
  const appliedServiceParamRef = useRef<string | null>(null);

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [serviceList, setServiceList] = useState<Service[]>(
    initialCatalog?.list ?? staticServices,
  );
  const [availability, setAvailability] = useState<AvailabilityMap>({});
  const [closedDates, setClosedDates] = useState<Set<string>>(new Set());
  const [siteBookingLoading, setSiteBookingLoading] = useState(false);
  const [siteError, setSiteError] = useState<string | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [successCode, setSuccessCode] = useState("");

  const dateOptions = useMemo(
    () => getDateOptions(locale, closedDates, availability),
    [locale, closedDates, availability],
  );
  const rtl = isRTL(locale);
  const steps = [dict.booking.step1, dict.booking.step2, dict.booking.step3];
  const primaryService = selectedServices[0] ?? null;
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce((sum, s) => sum + s.duration, 0);
  const combinedServiceNames = selectedServices
    .map((s) => s.name[locale])
    .join(rtl ? "، " : ", ");

  const timeSlotsForDay = useMemo(() => {
    if (!selectedDate) return [];
    const map = availability[selectedDate];
    if (!map) return [];
    return Object.keys(map).sort();
  }, [availability, selectedDate]);

  /** Silently sync catalog from API (covers transient SSR misses; no user-facing warning). */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const api = await fetchPublicServicesClient();
      if (cancelled) return;
      const catalog = catalogFromApi(api);
      if (!catalog || catalog.failed) return;
      setServiceList(catalog.list);
      setSelectedServices((prev) =>
        prev.map((s) => catalog.list.find((c) => c.id === s.id) ?? s),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshAvailability = useCallback(async () => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const from = formatLocalIsoDate(tomorrow);
    const duration = Math.max(totalDuration, 30);
    const [map, closed] = await Promise.all([
      fetchBookingAvailability(from, 60, duration),
      fetchPublicClosedDays(from, 60),
    ]);
    if (map) setAvailability(map);
    setClosedDates(new Set(closed));
  }, [totalDuration]);

  useEffect(() => {
    if (step === 2) void refreshAvailability();
  }, [step, refreshAvailability, totalDuration]);

  useEffect(() => {
    if (!selectedDate || !selectedTime) return;
    const av = availability[selectedDate]?.[selectedTime];
    if (av === false) setSelectedTime("");
  }, [availability, selectedDate, selectedTime]);

  useEffect(() => {
    if (selectedDate && closedDates.has(selectedDate)) {
      setSelectedDate("");
      setSelectedTime("");
    }
  }, [closedDates, selectedDate]);

  useEffect(() => {
    if (step === 3) setSiteError(null);
  }, [step]);

  const nextStep1Ref = useRef<HTMLDivElement>(null);
  const step2TopRef = useRef<HTMLDivElement>(null);
  const nextStep2Ref = useRef<HTMLButtonElement>(null);
  const timeGridRef = useRef<HTMLDivElement>(null);
  const [highlightStep1Next, setHighlightStep1Next] = useState(false);
  const [highlightStep2Next, setHighlightStep2Next] = useState(false);

  const scrollAfterTimeSelected = useCallback(() => {
    scrollToTarget(nextStep2Ref.current, { offsetPx: 24 });
    if (shouldAnimateBookingHighlight()) {
      setHighlightStep2Next(true);
    }
  }, []);

  const scrollToStep1Next = useCallback(() => {
    requestAnimationFrame(() => {
      scrollToTarget(nextStep1Ref.current, {
        offsetPx: 24,
        force: true,
        paddingBelowPx: 40,
        preferCenterOnDesktop: false,
      });
      if (shouldAnimateBookingHighlight()) {
        setHighlightStep1Next(true);
      }
    });
  }, []);

  function handleToggleService(service: Service) {
    appliedServiceParamRef.current = null;
    if (searchParams.get(BOOKING_SERVICE_PARAM)) {
      router.replace(`/${locale}#booking`, { scroll: false });
    }
    setSelectedServices((prev) => {
      const exists = prev.some((s) => s.id === service.id);
      const next = exists
        ? prev.filter((s) => s.id !== service.id)
        : [...prev, service];
      if (!exists && prev.length === 0) scrollToStep1Next();
      return next;
    });
  }

  useEffect(() => {
    if (step !== 1) setHighlightStep1Next(false);
  }, [step]);

  /** Step 1 → 2: scroll to the top of the date/time step. */
  useEffect(() => {
    if (step !== 2 || direction !== 1) return;
    const t = window.setTimeout(() => {
      scrollToTarget(step2TopRef.current, {
        offsetPx: 24,
        force: true,
        alignTop: true,
        paddingAbovePx: 8,
      });
    }, 420);
    return () => window.clearTimeout(t);
  }, [step, direction]);

  /** Step 2: gentle scroll to the time grid after choosing a date (not when time is already set). */
  useEffect(() => {
    if (step !== 2 || !selectedDate || selectedTime) return;
    const t = setTimeout(() => {
      scrollToTarget(timeGridRef.current, { offsetPx: 32 });
    }, 120);
    return () => clearTimeout(t);
  }, [selectedDate, selectedTime, step]);

  /** Step 2: scroll + highlight on Next after choosing a time. */
  useEffect(() => {
    if (step !== 2 || !selectedTime) return;
    const t = setTimeout(() => {
      scrollAfterTimeSelected();
    }, 150);
    return () => clearTimeout(t);
  }, [selectedTime, step, scrollAfterTimeSelected]);

  useEffect(() => {
    if (step !== 2) setHighlightStep2Next(false);
  }, [step]);

  /** Pre-select service from ?service=id (service cards → book via website). */
  useEffect(() => {
    const serviceId = searchParams.get(BOOKING_SERVICE_PARAM);
    if (!serviceId) {
      appliedServiceParamRef.current = null;
      return;
    }
    if (appliedServiceParamRef.current === serviceId) return;

    const match = serviceList.find((s) => s.id === serviceId);
    if (!match) return;

    appliedServiceParamRef.current = serviceId;
    setSelectedServices([match]);
    setDirection(1);
    setStep(2);
    setSelectedDate("");
    setSelectedTime("");

    const scrollT = window.setTimeout(() => {
      document.getElementById("booking")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 120);

    router.replace(`/${locale}#booking`, { scroll: false });

    return () => window.clearTimeout(scrollT);
  }, [searchParams, serviceList, locale, router]);

  /** Deep-link from other routes: /{locale}#booking */
  useEffect(() => {
    let timeoutId: number | undefined;
    function scrollIfBookingHash() {
      if (typeof window === "undefined") return;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (window.location.hash !== "#booking") return;
      const el = document.getElementById("booking");
      if (!el) return;
      timeoutId = window.setTimeout(() => {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        timeoutId = undefined;
      }, 120);
    }
    scrollIfBookingHash();
    window.addEventListener("hashchange", scrollIfBookingHash);
    return () => {
      window.removeEventListener("hashchange", scrollIfBookingHash);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, []);

  function goTo(next: number) {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  }

  function formatDateLabel(dateStr: string) {
    if (!dateStr) return "";
    const date = parseIsoLocalDate(dateStr);
    if (!date) return "";
    return date.toLocaleDateString(localeTags[locale], {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function handleConfirmWhatsApp() {
    if (!primaryService || !selectedDate || !selectedTime) return;
    const url = buildWhatsAppUrl(
      locale,
      combinedServiceNames,
      formatDateLabel(selectedDate),
      selectedTime
    );
    window.open(url, "_blank");
  }

  async function handleNearest() {
    if (!primaryService) return;
    const from = dateOptions[0]?.value;
    const n = await fetchNearestSlot(primaryService.id, from, {
      durationMinutes: Math.max(totalDuration, 30),
      extraServiceIds: selectedServices.slice(1).map((s) => s.id),
    });
    if (!n.ok) {
      if (n.reason === "service_not_found") {
        window.alert(dict.booking.nearestServiceNotInCatalog);
      } else if (n.reason === "no_slot") {
        window.alert(dict.booking.noNearestSlot);
      } else {
        window.alert(dict.booking.nearestSlotFailed);
      }
      return;
    }
    setSelectedDate(n.booking_date);
    setSelectedTime(n.time_slot);
  }

  async function handleConfirmSite() {
    if (!primaryService || !selectedDate || !selectedTime) return;
    setSiteBookingLoading(true);
    setSiteError(null);
    const r = await createPublicBooking({
      service_id: primaryService.id,
      extra_service_ids: selectedServices.slice(1).map((s) => s.id),
      booking_date: selectedDate,
      time_slot: selectedTime,
    });
    setSiteBookingLoading(false);
    if (!r.ok) {
      const msg = /not available for booking|outside branch opening hours/i.test(
        r.detail,
      )
        ? dict.booking.closedDate
        : r.detail || dict.booking.bookingFailed;
      setSiteError(msg);
      void refreshAvailability();
      return;
    }
    setSuccessCode(r.confirmation_code);
    setSuccessOpen(true);
  }

  function closeSuccessModal() {
    setSuccessOpen(false);
    setSuccessCode("");
    setStep(1);
    setSelectedServices([]);
    setSelectedDate("");
    setSelectedTime("");
    void refreshAvailability();
  }

  return (
    <section
      id="booking"
      className="section-padding relative overflow-hidden bg-primary-dark scroll-mt-24 md:scroll-mt-28"
    >
      <BookingSuccessModal
        open={successOpen}
        confirmationCode={successCode}
        title={dict.booking.successTitle}
        body={dict.booking.successBody}
        codeLabel={dict.booking.successCodeLabel}
        closeLabel={dict.booking.successClose}
        copiedLabel={dict.booking.successCopied}
        onClose={closeSuccessModal}
      />
      {/* Animated ambient background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <motion.div
          className="absolute w-[700px] h-[700px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(198,167,106,0.055) 0%, transparent 65%)",
            top: "-20%",
            left: "-15%",
          }}
          animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute w-[600px] h-[600px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(198,167,106,0.04) 0%, transparent 65%)",
            bottom: "-20%",
            right: "-10%",
          }}
          animate={{ x: [0, -35, 0], y: [0, -25, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut", delay: 3 }}
        />
        <div className="absolute inset-0 opacity-[0.025]" style={{
          backgroundImage: "repeating-linear-gradient(0deg, #c6a76a 0px, #c6a76a 1px, transparent 1px, transparent 80px), repeating-linear-gradient(90deg, #c6a76a 0px, #c6a76a 1px, transparent 1px, transparent 80px)",
        }} />
      </div>

      <div className="container-luxury relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.h2
            className="font-heading text-4xl md:text-5xl font-bold text-light gold-underline gold-underline-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {dict.booking.title}
          </motion.h2>
        </div>

        <motion.div
          className="max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease }}
        >
          {/* ── Stepper ────────────────────────────────── */}
          <div className="flex items-center justify-center mb-10 px-4">
            {steps.map((label, i) => {
              const num = i + 1;
              const isDone = step > num;
              const isActive = step === num;

              return (
                <div key={i} className="flex items-center">
                  {/* Node */}
                  <div className="flex flex-col items-center gap-2.5">
                    <motion.div
                      className="relative w-10 h-10 flex items-center justify-center"
                      animate={{
                        scale: isActive ? 1.12 : 1,
                      }}
                      transition={{ duration: 0.5, ease }}
                    >
                      {/* Ring */}
                      <div
                        className="absolute inset-0 rounded-full border-2 transition-all duration-700"
                        style={{
                          borderColor: isDone || isActive
                            ? "#c6a76a"
                            : "rgba(255,255,255,0.15)",
                          backgroundColor: isDone
                            ? "#c6a76a"
                            : isActive
                            ? "rgba(198,167,106,0.12)"
                            : "transparent",
                        }}
                      />
                      {/* Pulse ring for active */}
                      {isActive && (
                        <motion.div
                          className="absolute inset-0 rounded-full border border-gold/40"
                          animate={{ scale: [1, 1.55], opacity: [0.6, 0] }}
                          transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                        />
                      )}
                      {/* Icon / number */}
                      <span className="relative z-10">
                        <AnimatePresence mode="wait">
                          {isDone ? (
                            <motion.span
                              key="check"
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 0.4, ease }}
                            >
                              <Check className="w-4 h-4 text-primary-dark" strokeWidth={3} />
                            </motion.span>
                          ) : (
                            <motion.span
                              key="num"
                              className={`text-xs font-bold ${isActive ? "text-gold" : "text-light/30"}`}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ duration: 0.3 }}
                            >
                              {num}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </span>
                    </motion.div>

                    <span
                      className={`text-[10px] uppercase tracking-widest hidden sm:block transition-colors duration-500 ${
                        isActive ? "text-gold" : isDone ? "text-gold/55" : "text-light/25"
                      }`}
                    >
                      {label}
                    </span>
                  </div>

                  {/* Connector */}
                  {i < steps.length - 1 && (
                    <div className="relative mx-3 mb-6 h-px w-20 sm:w-32 bg-white/10 overflow-hidden">
                      <motion.div
                        className="absolute inset-y-0 left-0 bg-gold"
                        animate={{ width: step > num ? "100%" : "0%" }}
                        transition={{ duration: 0.8, ease }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ── Step Content ──────────────────────────── */}
          <div className="relative bg-secondary-dark/60 border border-white/8 backdrop-blur-sm overflow-hidden"
            style={{ boxShadow: "0 24px 80px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.04)" }}
          >
            {/* Gold top edge */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />

            <AnimatePresence mode="wait" custom={direction}>
              {/* ── STEP 1: Select Service ─────────────── */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  custom={direction}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="p-6 md:p-10"
                >
                  <div className="flex items-center gap-3 mb-8">
                    <Scissors className="w-5 h-5 text-gold" strokeWidth={1.5} />
                    <h3 className="font-heading text-2xl font-bold text-light">
                      {dict.booking.step1}
                    </h3>
                  </div>

                  <p className="mb-5 -mt-3 text-xs text-light/40">
                    {dict.booking.multiServiceHint}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {serviceList.map((service, idx) => {
                      const isSelected = selectedServices.some(
                        (s) => s.id === service.id,
                      );
                      return (
                        <motion.button
                          key={service.id}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5, delay: idx * 0.05, ease }}
                          onClick={() => handleToggleService(service)}
                          className="relative text-start p-4 border transition-all duration-400 overflow-hidden group"
                          style={{
                            borderColor: isSelected
                              ? "#c6a76a"
                              : "rgba(255,255,255,0.08)",
                            backgroundColor: isSelected
                              ? "rgba(198,167,106,0.08)"
                              : "transparent",
                            boxShadow: isSelected
                              ? "0 0 20px rgba(198,167,106,0.12)"
                              : "none",
                          }}
                        >
                          {/* Hover fill */}
                          <div
                            className="absolute inset-0 transition-opacity duration-400 pointer-events-none"
                            style={{
                              background: "radial-gradient(ellipse at 30% 50%, rgba(198,167,106,0.06) 0%, transparent 65%)",
                              opacity: isSelected ? 1 : 0,
                            }}
                          />

                          <div className="relative z-10 flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <p
                                className="font-heading font-semibold text-base transition-colors duration-300"
                                style={{ color: isSelected ? "#c6a76a" : "#f4f4f4" }}
                              >
                                {service.name[locale]}
                              </p>
                              <div className="flex items-center gap-3 mt-1.5">
                                <span className="text-gold font-bold text-sm">
                                  {service.currency}{service.price}
                                </span>
                                <span className="flex items-center gap-1 text-light/35 text-xs">
                                  <Clock className="w-3 h-3" />
                                  {service.duration} {dict.services.minutes}
                                </span>
                              </div>
                            </div>

                            <AnimatePresence>
                              {isSelected && (
                                <motion.span
                                  initial={{ scale: 0, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0, opacity: 0 }}
                                  transition={{ duration: 0.35, ease }}
                                  className="flex-shrink-0 w-5 h-5 rounded-full bg-gold flex items-center justify-center mt-0.5"
                                >
                                  <Check className="w-2.5 h-2.5 text-primary-dark" strokeWidth={3} />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </div>

                          {/* Bottom hover line */}
                          <div
                            className="absolute bottom-0 left-0 h-px bg-gold transition-all duration-500"
                            style={{ width: isSelected ? "100%" : "0%" }}
                          />
                        </motion.button>
                      );
                    })}
                  </div>

                  <div
                    ref={nextStep1Ref}
                    className="mt-8 flex flex-wrap items-center justify-between gap-4 scroll-mt-28"
                  >
                    <AnimatePresence>
                      {selectedServices.length > 1 && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          className="flex items-center gap-3 text-xs text-light/60"
                        >
                          <span>
                            {tpl(dict.booking.multiServiceSummary, {
                              count: selectedServices.length,
                            })}
                          </span>
                          <span className="text-gold font-bold">
                            {primaryService?.currency}{totalPrice}
                          </span>
                          <span className="flex items-center gap-1 text-light/40">
                            <Clock className="w-3 h-3" />
                            {totalDuration} {dict.services.minutes}
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <motion.button
                      onClick={() => { if (primaryService) goTo(2); }}
                      disabled={!primaryService}
                      className={`relative ms-auto flex items-center gap-2 px-8 py-3 text-xs font-semibold tracking-[0.18em] uppercase overflow-hidden transition-all duration-400${highlightStep1Next ? " booking-cta-highlight" : ""}`}
                      style={{
                        backgroundColor: primaryService ? "#c6a76a" : "transparent",
                        color: primaryService ? "#0f0f0f" : "rgba(244,244,244,0.3)",
                        border: `1px solid ${primaryService ? "#c6a76a" : "rgba(255,255,255,0.12)"}`,
                        cursor: primaryService ? "pointer" : "not-allowed",
                      }}
                      whileHover={primaryService ? { scale: 1.02 } : {}}
                      whileTap={primaryService ? { scale: 0.98 } : {}}
                      onAnimationEnd={() => setHighlightStep1Next(false)}
                    >
                      {dict.booking.next}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {/* ── STEP 2: Date & Time ────────────────── */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  custom={direction}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="p-6 md:p-10"
                >
                  <div ref={step2TopRef} className="flex items-center gap-3 mb-8 scroll-mt-28">
                    <CalendarDays className="w-5 h-5 text-gold" strokeWidth={1.5} />
                    <h3 className="font-heading text-2xl font-bold text-light">
                      {dict.booking.step2}
                    </h3>
                  </div>

                  {/* Date */}
                  <div className="mb-8">
                    <p className="text-gold/70 text-[10px] uppercase tracking-[0.22em] mb-4 font-semibold">
                      {dict.booking.selectDate}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {dateOptions.map((date, idx) => {
                        const isSel = selectedDate === date.value;
                        return (
                          <motion.button
                            key={date.value}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: idx * 0.04, ease }}
                            onClick={() => setSelectedDate(date.value)}
                            className="relative py-3 px-2 text-center text-sm transition-all duration-350 overflow-hidden"
                            style={{
                              border: `1px solid ${isSel ? "#c6a76a" : "rgba(255,255,255,0.08)"}`,
                              backgroundColor: isSel ? "rgba(198,167,106,0.1)" : "transparent",
                              color: isSel ? "#c6a76a" : "rgba(244,244,244,0.6)",
                              boxShadow: isSel ? "0 0 16px rgba(198,167,106,0.1)" : "none",
                            }}
                            whileHover={{ borderColor: "rgba(198,167,106,0.45)", color: "#f4f4f4" }}
                            whileTap={{ scale: 0.97 }}
                          >
                            {isSel && (
                              <motion.div
                                layoutId="date-bg"
                                className="absolute inset-0 bg-gold/5"
                                transition={{ duration: 0.4, ease }}
                              />
                            )}
                            <span className="relative z-10">{date.label}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time */}
                  <div ref={timeGridRef} className="mb-8">
                    <div className="mb-4">
                      <p className="text-gold/70 text-[10px] font-semibold uppercase tracking-[0.22em]">
                        {dict.booking.selectTime}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {timeSlotsForDay.map((time, idx) => {
                        const isSel = selectedTime === time;
                        const available =
                          availability[selectedDate]?.[time] === true;
                        const full = Boolean(selectedDate) && !available;
                        const canSelect = Boolean(selectedDate) && available;
                        return (
                          <motion.button
                            key={time}
                            type="button"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{
                              duration: 0.3,
                              delay: 0.15 + idx * 0.025,
                              ease,
                            }}
                            disabled={!canSelect}
                            onClick={() => {
                              if (canSelect) setSelectedTime(time);
                            }}
                            className="relative py-2.5 text-sm font-medium transition-all duration-350 overflow-hidden"
                            style={{
                              border: full
                                ? "1px solid rgba(255,255,255,0.05)"
                                : `1px solid ${isSel ? "#c6a76a" : "rgba(255,255,255,0.08)"}`,
                              backgroundColor: full
                                ? "rgba(0,0,0,0.25)"
                                : isSel
                                  ? "rgba(198,167,106,0.1)"
                                  : "transparent",
                              color: full
                                ? "rgba(244,244,244,0.2)"
                                : isSel
                                  ? "#c6a76a"
                                  : "rgba(244,244,244,0.55)",
                              cursor: !selectedDate || full ? "not-allowed" : "pointer",
                              opacity: !selectedDate
                                ? 0.45
                                : 1,
                            }}
                            whileHover={
                              canSelect
                                ? {
                                    borderColor: "rgba(198,167,106,0.45)",
                                    color: "#f4f4f4",
                                  }
                                : {}
                            }
                            whileTap={canSelect ? { scale: 0.95 } : {}}
                          >
                            {/* Diagonal strikethrough for fully-booked slots */}
                            {full && (
                              <span className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
                                <span
                                  style={{
                                    position: "absolute",
                                    top: "50%",
                                    left: "-8%",
                                    width: "116%",
                                    height: "1px",
                                    background: "rgba(255,255,255,0.13)",
                                    transform: "rotate(-14deg)",
                                    display: "block",
                                  }}
                                />
                              </span>
                            )}
                            <span className={full ? "opacity-40" : ""}>{time}</span>
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Nearest slot — compact, aligned with date/time chips */}
                    <div className="mt-5 flex justify-center">
                      <motion.button
                        type="button"
                        onClick={() => void handleNearest()}
                        disabled={!primaryService}
                        className="group relative inline-flex max-w-[min(100%,17rem)] items-center justify-center gap-2 overflow-hidden border px-3.5 py-2 text-start transition-[border-color,background-color,color,box-shadow] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/35 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] disabled:cursor-not-allowed disabled:opacity-35"
                        style={{
                          borderColor: "rgba(198, 167, 106, 0.22)",
                          backgroundColor: "rgba(198, 167, 106, 0.03)",
                          color: "rgba(198, 167, 106, 0.82)",
                          boxShadow: "none",
                        }}
                        whileHover={
                          primaryService
                            ? {
                                borderColor: "rgba(198, 167, 106, 0.48)",
                                backgroundColor: "rgba(198, 167, 106, 0.07)",
                              }
                            : {}
                        }
                        whileTap={primaryService ? { scale: 0.98 } : {}}
                      >
                        <span
                          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                          aria-hidden
                        />
                        <Sparkles
                          className="h-3.5 w-3.5 shrink-0 text-gold/55 transition-colors duration-300 group-hover:text-gold"
                          strokeWidth={1.5}
                          aria-hidden
                        />
                        <span
                          className={`min-w-0 flex-1 leading-snug transition-colors duration-300 group-hover:text-gold ${
                            rtl
                              ? "font-arabic text-[0.8125rem] font-medium tracking-normal text-center"
                              : "text-[11px] font-medium tracking-[0.06em] text-center sm:text-xs"
                          }`}
                        >
                          {dict.booking.nearestSlot}
                        </span>
                      </motion.button>
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <motion.button
                      onClick={() => goTo(1)}
                      className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold tracking-widest uppercase text-light/50 border border-white/10 hover:border-white/25 hover:text-light/80 transition-all duration-300"
                      whileTap={{ scale: 0.97 }}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      {dict.booking.back}
                    </motion.button>
                    <motion.button
                      ref={nextStep2Ref}
                      onClick={() => { if (selectedDate && selectedTime) goTo(3); }}
                      disabled={!selectedDate || !selectedTime}
                      className={`flex items-center gap-2 px-8 py-3 text-xs font-semibold tracking-[0.18em] uppercase transition-all duration-400${highlightStep2Next ? " booking-cta-highlight" : ""}`}
                      style={{
                        backgroundColor: selectedDate && selectedTime ? "#c6a76a" : "transparent",
                        color: selectedDate && selectedTime ? "#0f0f0f" : "rgba(244,244,244,0.3)",
                        border: `1px solid ${selectedDate && selectedTime ? "#c6a76a" : "rgba(255,255,255,0.12)"}`,
                        cursor: selectedDate && selectedTime ? "pointer" : "not-allowed",
                      }}
                      whileHover={selectedDate && selectedTime ? { scale: 1.02 } : {}}
                      whileTap={selectedDate && selectedTime ? { scale: 0.98 } : {}}
                      onAnimationEnd={() => setHighlightStep2Next(false)}
                    >
                      {dict.booking.next}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {/* ── STEP 3: Confirm ────────────────────── */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  custom={direction}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="p-6 md:p-10"
                >
                  <div className="flex items-center gap-3 mb-8">
                    <Check className="w-5 h-5 text-gold" strokeWidth={2} />
                    <h3 className="font-heading text-2xl font-bold text-light">
                      {dict.booking.step3}
                    </h3>
                  </div>

                  {/* Summary card — metallic light-sweep border */}
                  <div className="booking-light-border mb-8">
                    <div className="booking-inner overflow-hidden">
                    {(() => {
                      const rows = [
                        {
                          icon: <Scissors className="w-3.5 h-3.5 text-gold" strokeWidth={1.5} />,
                          label:
                            selectedServices.length > 1
                              ? dict.booking.multiServiceLabel
                              : dict.admin.appointments.service,
                          value: combinedServiceNames,
                          valueClass: "text-light font-medium",
                        },
                        {
                          icon: <CalendarDays className="w-3.5 h-3.5 text-gold" strokeWidth={1.5} />,
                          label: dict.admin.appointments.date,
                          value: formatDateLabel(selectedDate),
                          valueClass: "text-light font-medium",
                        },
                        {
                          icon: <Timer className="w-3.5 h-3.5 text-gold" strokeWidth={1.5} />,
                          label: dict.admin.appointments.time,
                          value: selectedTime,
                          valueClass: "text-light font-medium",
                        },
                        {
                          icon: <Clock className="w-3.5 h-3.5 text-gold" strokeWidth={1.5} />,
                          label: dict.admin.servicesAdmin.duration,
                          value: `${totalDuration} ${dict.services.minutes}`,
                          valueClass: "text-light font-medium",
                        },
                        {
                          icon: <BadgeDollarSign className="w-3.5 h-3.5 text-gold" strokeWidth={1.5} />,
                          label: dict.admin.servicesAdmin.price,
                          value: `${primaryService?.currency}${totalPrice}`,
                          valueClass: "text-gold font-heading font-bold text-xl",
                        },
                      ];
                      return rows.map((row, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: 16 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.5, delay: i * 0.09, ease }}
                        >
                          <div className="flex items-center justify-between px-6 py-4">
                            <div className="flex items-center gap-2.5">
                              {row.icon}
                              <span className="text-light/40 text-[10px] uppercase tracking-[0.2em] font-semibold">
                                {row.label}
                              </span>
                            </div>
                            <span className={row.valueClass}>{row.value}</span>
                          </div>
                          {i < rows.length - 1 && (
                            <div className="h-px bg-white/6 mx-6" />
                          )}
                        </motion.div>
                      ));
                    })()}
                    </div>
                  </div>

                  {siteError && (
                    <p
                      className="mb-6 text-center text-sm text-red-400/90"
                      role="alert"
                    >
                      {siteError}
                    </p>
                  )}

                  <motion.p
                    className="mb-6 text-center text-light/40 text-xs leading-relaxed tracking-wide"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.45 }}
                  >
                    {dict.booking.step3ChooseChannel}
                  </motion.p>

                  <div className="mb-8 flex flex-col gap-3">
                    <motion.button
                      type="button"
                      onClick={handleConfirmWhatsApp}
                      className="relative flex w-full items-center justify-center gap-2.5 px-10 py-3.5 text-sm font-semibold tracking-wider uppercase"
                      style={{
                        background: "linear-gradient(135deg, #22c55e, #16a34a)",
                        color: "#fff",
                        boxShadow: "0 4px 20px rgba(34,197,94,0.3)",
                      }}
                      whileHover={{ scale: 1.02, boxShadow: "0 6px 30px rgba(34,197,94,0.45)" }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.3, ease }}
                    >
                      <MessageCircle className="w-4 h-4" />
                      {dict.booking.confirm}
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={() => void handleConfirmSite()}
                      disabled={siteBookingLoading}
                      className="flex w-full items-center justify-center gap-2 border border-gold/55 bg-gold/10 px-10 py-3.5 text-sm font-semibold tracking-wider text-gold transition hover:bg-gold/20 disabled:opacity-50"
                      whileTap={{ scale: siteBookingLoading ? 1 : 0.98 }}
                    >
                      {siteBookingLoading
                        ? dict.common.loading
                        : dict.booking.confirmOnSite}
                    </motion.button>
                  </div>

                  <div className="flex justify-start">
                    <motion.button
                      type="button"
                      onClick={() => goTo(2)}
                      className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold tracking-widest uppercase text-light/50 border border-white/10 hover:border-white/25 hover:text-light/80 transition-all duration-300"
                      whileTap={{ scale: 0.97 }}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      {dict.booking.back}
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
