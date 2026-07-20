import type { Branch, Locale } from "@/types";
import type { SiteSettings } from "@/lib/api/site-settings";

export type BranchHoursRecord = Record<Locale, string>;

const LOCALES: Locale[] = ["en", "ar", "fr", "nl", "tr"];

export function emptyHoursRecord(): BranchHoursRecord {
  return { en: "", ar: "", fr: "", nl: "", tr: "" };
}

export function hoursFromBranch(branch: Branch): BranchHoursRecord {
  return { ...branch.hours };
}

export function parseBranchHoursMap(raw: unknown): Record<string, Partial<BranchHoursRecord>> {
  const out: Record<string, Partial<BranchHoursRecord>> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [bid, v] of Object.entries(raw)) {
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const o = v as Record<string, unknown>;
    const rec: Partial<BranchHoursRecord> = {};
    for (const loc of LOCALES) {
      const val = o[loc];
      if (typeof val === "string" && val.trim()) rec[loc] = val.trim();
    }
    if (Object.keys(rec).length > 0) out[bid] = rec;
  }
  return out;
}

export function hasStoredBranchHours(
  settings: SiteSettings | null | undefined,
  branchId: string,
): boolean {
  const h = settings?.branch_hours?.[branchId];
  if (!h) return false;
  return LOCALES.some((loc) => Boolean(h[loc]?.trim()));
}

export function resolveBranchHours(
  branch: Branch,
  settings: SiteSettings | null | undefined,
  locale: Locale,
): string {
  const stored = settings?.branch_hours?.[branch.id];
  if (stored) {
    const preferred = stored[locale]?.trim();
    if (preferred) return preferred;
    const en = stored.en?.trim();
    if (en) return en;
    for (const loc of LOCALES) {
      const t = stored[loc]?.trim();
      if (t) return t;
    }
  }
  return branch.hours[locale];
}

export function hoursDraftForBranch(
  branch: Branch,
  settings: SiteSettings | null | undefined,
): BranchHoursRecord {
  const stored = settings?.branch_hours?.[branch.id];
  if (!stored || !hasStoredBranchHours(settings, branch.id)) {
    return hoursFromBranch(branch);
  }
  const draft = emptyHoursRecord();
  for (const loc of LOCALES) {
    draft[loc] = stored[loc]?.trim() || branch.hours[loc] || "";
  }
  return draft;
}

export function hoursPayloadFromDraft(draft: BranchHoursRecord): BranchHoursRecord {
  const out = emptyHoursRecord();
  for (const loc of LOCALES) {
    out[loc] = (draft[loc] ?? "").trim();
  }
  return out;
}
