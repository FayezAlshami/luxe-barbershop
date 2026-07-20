"use client";

import { format } from "date-fns";
import {
  ar,
  enUS,
  fr as frLocale,
  nl as nlLocale,
  tr as trLocale,
} from "date-fns/locale";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DayPicker } from "react-day-picker";

import { defaultLocale, isRTL, locales as appLocales } from "@/lib/i18n/config";
import type { Locale } from "@/types";

import "react-day-picker/style.css";

const dfLocales = {
  en: enUS,
  ar,
  fr: frLocale,
  nl: nlLocale,
  tr: trLocale,
} as const;

const UI_LABELS: Record<
  Locale,
  { clear: string; today: string; pick: string }
> = {
  en: { clear: "Clear", today: "Today", pick: "Select date" },
  ar: { clear: "مسح", today: "اليوم", pick: "اختر التاريخ" },
  fr: { clear: "Effacer", today: "Aujourd’hui", pick: "Choisir la date" },
  nl: { clear: "Wissen", today: "Vandaag", pick: "Kies datum" },
  tr: { clear: "Temizle", today: "Bugün", pick: "Tarih seç" },
};

function parseIsoLocal(s: string): Date | undefined {
  if (!s?.trim()) return undefined;
  const [y, m, d] = s.split("-").map((x) => Number(x));
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d);
}

function toIsoLocal(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

export type AdminDatePickerProps = {
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
};

export function AdminDatePicker({
  value,
  onChange,
  disabled,
  placeholder,
  className,
}: AdminDatePickerProps) {
  const params = useParams();
  const raw =
    typeof params?.locale === "string" ? params.locale : defaultLocale;
  const loc = (appLocales.includes(raw as Locale) ? raw : defaultLocale) as Locale;
  const dfLocale = dfLocales[loc] ?? enUS;
  const labels = UI_LABELS[loc];

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuBox, setMenuBox] = useState({ top: 0, left: 0, width: 312 });
  const selected = parseIsoLocal(value);

  const updateMenuPosition = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const w = Math.min(328, Math.max(280, r.width));
    let left = r.left;
    const pad = 12;
    if (left + w > window.innerWidth - pad) {
      left = Math.max(pad, window.innerWidth - w - pad);
    }
    setMenuBox({ top: r.bottom + 6, left, width: w });
  }, []);

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();
    window.addEventListener("scroll", updateMenuPosition, true);
    window.addEventListener("resize", updateMenuPosition);
    return () => {
      window.removeEventListener("scroll", updateMenuPosition, true);
      window.removeEventListener("resize", updateMenuPosition);
    };
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onPointer(e: PointerEvent) {
      const t = e.target as Node;
      if (rootRef.current?.contains(t)) return;
      if ((e.target as HTMLElement)?.closest?.("[data-luxe-daypicker-menu]"))
        return;
      setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, [open]);

  const luxeStyle: React.CSSProperties = {
    "--rdp-accent-color": "#c6a76a",
    "--rdp-accent-background-color": "rgba(198, 167, 106, 0.16)",
    "--rdp-day_button-border-radius": "0.5rem",
    "--rdp-selected-border": "2px solid rgba(198, 167, 106, 0.85)",
    "--rdp-today-color": "#c6a76a",
    "--rdp-outside-opacity": "0.35",
    "--rdp-weekday-opacity": "0.55",
    "--rdp-nav_button-height": "2.25rem",
    "--rdp-nav_button-width": "2.25rem",
  } as React.CSSProperties;

  const display = selected
    ? format(selected, "PP", { locale: dfLocale })
    : (placeholder ?? labels.pick);

  const y = new Date().getFullYear();

  return (
    <div ref={rootRef} className={`relative ${className ?? ""}`}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          if (disabled) return;
          if (!open) updateMenuPosition();
          setOpen((o) => !o);
        }}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-start text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition hover:border-gold/28 focus:border-gold/45 focus:ring-1 focus:ring-gold/25 disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span
          className={
            selected ? "text-light tabular-nums" : "text-light/38"
          }
        >
          {display}
        </span>
        <Calendar
          className="h-4 w-4 shrink-0 text-gold/55"
          strokeWidth={1.5}
          aria-hidden
        />
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              data-luxe-daypicker-menu
              className="fixed z-[9999] rounded-2xl border border-gold/22 bg-[#0e0e0e] p-1 shadow-[0_28px_64px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(198,167,106,0.12)] ring-1 ring-white/[0.05]"
              style={{
                top: menuBox.top,
                left: menuBox.left,
                width: menuBox.width,
              }}
              role="dialog"
              aria-label={labels.pick}
            >
              <div
                className="[&_.rdp-root]:text-light [&_.rdp-month_caption]:text-light [&_.rdp-caption_label]:text-light [&_.rdp-weekday]:text-[11px] [&_.rdp-weekday]:font-semibold [&_.rdp-weekday]:uppercase [&_.rdp-weekday]:tracking-wider [&_.rdp-day]:text-sm [&_.rdp-selected]:!text-sm [&_.rdp-day_button]:min-h-[2.25rem] [&_.rdp-day_button]:min-w-[2.25rem] [&_.rdp-day_button]:text-light/90 [&_.rdp-day_button]:transition-colors [&_.rdp-day_button:hover]:bg-white/[0.06] [&_.rdp-selected_.rdp-day_button]:bg-gold/90 [&_.rdp-selected_.rdp-day_button]:text-[#141210] [&_.rdp-selected_.rdp-day_button]:shadow-[0_0_0_1px_rgba(198,167,106,0.4)] [&_.rdp-outside]:text-light/30 [&_.rdp-button_previous]:rounded-lg [&_.rdp-button_previous]:border [&_.rdp-button_previous]:border-white/10 [&_.rdp-button_previous]:bg-white/[0.04] [&_.rdp-button_previous]:text-gold/90 [&_.rdp-button_previous]:hover:border-gold/35 [&_.rdp-button_next]:rounded-lg [&_.rdp-button_next]:border [&_.rdp-button_next]:border-white/10 [&_.rdp-button_next]:bg-white/[0.04] [&_.rdp-button_next]:text-gold/90 [&_.rdp-button_next]:hover:border-gold/35 [&_select]:rounded-lg [&_select]:border [&_select]:border-gold/20 [&_select]:bg-[#121212] [&_select]:px-2 [&_select]:py-1.5 [&_select]:text-xs [&_select]:text-light [&_select]:outline-none [&_select]:focus:border-gold/45"
              >
                <DayPicker
                  mode="single"
                  selected={selected}
                  onSelect={(d) => {
                    if (d) {
                      onChange(toIsoLocal(d));
                      setOpen(false);
                    }
                  }}
                  locale={dfLocale}
                  captionLayout="dropdown"
                  fromYear={y - 6}
                  toYear={y + 4}
                  dir={isRTL(loc) ? "rtl" : "ltr"}
                  className="!p-3 !text-sm"
                  style={luxeStyle}
                  components={{
                    Chevron: ({ orientation, className: cn, size }) => {
                      const dim = typeof size === "number" ? size : 18;
                      if (orientation === "left")
                        return <ChevronLeft className={cn} size={dim} />;
                      if (orientation === "right")
                        return <ChevronRight className={cn} size={dim} />;
                      if (orientation === "down")
                        return <ChevronDown className={cn} size={dim} />;
                      return <ChevronUp className={cn} size={dim} />;
                    },
                  }}
                  footer={
                    <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] px-1 pt-3">
                      <button
                        type="button"
                        className="rounded-lg px-2 py-1.5 text-xs font-semibold text-light/50 transition hover:bg-white/[0.06] hover:text-gold/90"
                        onClick={() => {
                          onChange("");
                          setOpen(false);
                        }}
                      >
                        {labels.clear}
                      </button>
                      <button
                        type="button"
                        className="rounded-lg px-2 py-1.5 text-xs font-semibold text-gold/90 transition hover:bg-gold/[0.12] hover:text-gold"
                        onClick={() => {
                          onChange(toIsoLocal(new Date()));
                          setOpen(false);
                        }}
                      >
                        {labels.today}
                      </button>
                    </div>
                  }
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
