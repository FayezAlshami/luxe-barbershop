"use client";

import { usePathname, useRouter } from "next/navigation";
import { locales, localeNames } from "@/lib/i18n/config";
import type { Locale } from "@/types";

type AdminLanguageSwitcherProps = {
  currentLocale: Locale;
  label: string;
};

export function AdminLanguageSwitcher({
  currentLocale,
  label,
}: AdminLanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();

  function switchTo(next: Locale) {
    if (next === currentLocale) return;
    const parts = pathname.split("/").filter(Boolean);
    if (parts.length === 0) {
      router.push(`/${next}/admin/dashboard`);
      router.refresh();
      return;
    }
    if (locales.includes(parts[0] as Locale)) {
      parts[0] = next;
    } else {
      parts.unshift(next);
    }
    router.push(`/${parts.join("/")}`);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-[10px] uppercase tracking-wider text-light/35 sm:inline">
        {label}
      </span>
      <label className="sr-only" htmlFor="admin-locale">
        {label}
      </label>
      <select
        id="admin-locale"
        value={currentLocale}
        onChange={(e) => switchTo(e.target.value as Locale)}
        className="cursor-pointer border border-white/15 bg-[#141414] px-2.5 py-1.5 text-xs font-medium text-light/85 outline-none transition hover:border-gold/35 focus:border-gold/50"
      >
        {locales.map((loc) => (
          <option key={loc} value={loc}>
            {localeNames[loc]}
          </option>
        ))}
      </select>
    </div>
  );
}
