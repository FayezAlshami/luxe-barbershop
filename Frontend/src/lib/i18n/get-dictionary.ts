import { cache } from "react";
import type { Locale, Dictionary } from "@/types";

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((m) => m.default as Dictionary),
  ar: () => import("./dictionaries/ar.json").then((m) => m.default as Dictionary),
  fr: () => import("./dictionaries/fr.json").then((m) => m.default as Dictionary),
  nl: () => import("./dictionaries/nl.json").then((m) => m.default as Dictionary),
  tr: () => import("./dictionaries/tr.json").then((m) => m.default as Dictionary),
};

export const getDictionary = cache(async (locale: Locale): Promise<Dictionary> => {
  return dictionaries[locale]();
});
