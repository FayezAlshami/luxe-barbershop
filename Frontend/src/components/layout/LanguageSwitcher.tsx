"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { locales, localeNames, localeFlags } from "@/lib/i18n/config";
import type { Locale } from "@/types";

interface LanguageSwitcherProps {
  locale: Locale;
  pathname: string;
  compact?: boolean;
}

export function LanguageSwitcher({ locale, pathname, compact }: LanguageSwitcherProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function getLocalizedPath(targetLocale: Locale): string {
    const segments = pathname.split("/");
    segments[1] = targetLocale;
    return segments.join("/") || `/${targetLocale}`;
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-sm text-light/80 hover:text-gold transition-colors duration-200 py-1 px-2 rounded"
        aria-label="Select language"
      >
        <span>{localeFlags[locale]}</span>
        {!compact && (
          <span className="uppercase tracking-wider text-xs font-medium">{locale}</span>
        )}
        <ChevronDown
          className={`w-3 h-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute top-full mt-2 right-0 bg-secondary-dark border border-gold/20 rounded-md shadow-xl shadow-black/40 overflow-hidden z-50 min-w-36">
          {locales.map((loc) => (
            <Link
              key={loc}
              href={getLocalizedPath(loc)}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors duration-150 ${
                loc === locale
                  ? "bg-gold/10 text-gold"
                  : "text-light/80 hover:bg-white/5 hover:text-light"
              }`}
            >
              <span>{localeFlags[loc]}</span>
              <span className="font-medium">{localeNames[loc]}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
