import type { Locale } from "@/types";

export const locales: Locale[] = ["en", "ar", "fr", "nl", "tr"];
export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  fr: "Français",
  nl: "Nederlands",
  tr: "Türkçe",
};

export const localeFlags: Record<Locale, string> = {
  en: "🇬🇧",
  ar: "🇸🇾",
  fr: "🇫🇷",
  nl: "🇳🇱",
  tr: "🇹🇷",
};

export const rtlLocales: Locale[] = ["ar"];

export const localeTags: Record<Locale, string> = {
  en: "en-GB",
  ar: "ar",
  fr: "fr-FR",
  nl: "nl-NL",
  tr: "tr-TR",
};

export function isRTL(locale: Locale): boolean {
  return rtlLocales.includes(locale);
}
