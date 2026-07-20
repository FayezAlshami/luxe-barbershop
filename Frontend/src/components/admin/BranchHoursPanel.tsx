"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, RefreshCw } from "lucide-react";
import { useParams } from "next/navigation";
import { branches } from "@/lib/data/branches";
import {
  hoursDraftForBranch,
  hasStoredBranchHours,
  hoursPayloadFromDraft,
  type BranchHoursRecord,
} from "@/lib/branch-hours";
import { translateAdminText } from "@/lib/api/admin-translate";
import {
  fetchAdminSiteSettings,
  SITE_SETTINGS_UPDATED_EVENT,
  updateAdminBranchHours,
  type SiteSettings,
} from "@/lib/api/site-settings";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import { defaultLocale, locales as appLocales, localeNames } from "@/lib/i18n/config";
import type { Dictionary, Locale } from "@/types";

type Copy = Dictionary["admin"]["branchHours"];

export function BranchHoursPanel({ copy }: { copy: Copy }) {
  const rtl = ADMIN_LAYOUT_RTL;
  const params = useParams();
  const raw =
    typeof params?.locale === "string" ? params.locale : defaultLocale;
  const referenceLocale = (
    appLocales.includes(raw as Locale) ? raw : defaultLocale
  ) as Locale;

  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [drafts, setDrafts] = useState<Record<string, BranchHoursRecord>>({});
  const [activeTab, setActiveTab] = useState<Record<string, Locale>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);

  const syncDrafts = useCallback((data: SiteSettings | null) => {
    if (!data) return;
    const next: Record<string, BranchHoursRecord> = {};
    const tabs: Record<string, Locale> = {};
    for (const b of branches) {
      next[b.id] = hoursDraftForBranch(b, data);
      tabs[b.id] = referenceLocale;
    }
    setDrafts(next);
    setActiveTab(tabs);
  }, [referenceLocale]);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminSiteSettings();
    setSettings(data);
    syncDrafts(data);
    setLoading(false);
    if (!data) setMessage({ kind: "error", text: copy.loadFailed });
  }, [copy.loadFailed, syncDrafts]);

  useEffect(() => {
    void load();
  }, [load]);

  function publish(next: SiteSettings) {
    setSettings(next);
    syncDrafts(next);
    window.dispatchEvent(
      new CustomEvent(SITE_SETTINGS_UPDATED_EVENT, { detail: next }),
    );
  }

  function setDraftField(branchId: string, locale: Locale, value: string) {
    setDrafts((prev) => ({
      ...prev,
      [branchId]: { ...prev[branchId], [locale]: value },
    }));
  }

  async function translateBranch(branchId: string) {
    const draft = drafts[branchId];
    if (!draft) return;
    const source = (draft[referenceLocale] ?? "").trim();
    if (!source) {
      setMessage({ kind: "error", text: copy.translateNeedsSource });
      return;
    }
    setTranslatingId(branchId);
    setMessage(null);
    const targets = appLocales.filter((l) => l !== referenceLocale);
    const result = await translateAdminText({
      sourceLocale: referenceLocale,
      text: source,
      context: "service_description",
      targetLocales: targets,
    });
    setTranslatingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.error || copy.translateFailed });
      return;
    }
    setDrafts((prev) => {
      const current = { ...prev[branchId] };
      for (const [loc, text] of Object.entries(result.translations)) {
        if (appLocales.includes(loc as Locale) && typeof text === "string") {
          current[loc as Locale] = text;
        }
      }
      return { ...prev, [branchId]: current };
    });
    setMessage({ kind: "success", text: copy.translateSuccess });
  }

  async function saveBranch(branchId: string) {
    const draft = drafts[branchId];
    if (!draft) return;
    const payload = hoursPayloadFromDraft(draft);
    if (!Object.values(payload).some((v) => v.trim())) {
      setMessage({ kind: "error", text: copy.validationRequired });
      return;
    }
    setSavingId(branchId);
    setMessage(null);
    const result = await updateAdminBranchHours(branchId, payload);
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.saveFailed });
      return;
    }
    publish(result.settings);
    setMessage({ kind: "success", text: copy.saveSuccess });
  }

  async function resetBranch(branchId: string) {
    if (!window.confirm(copy.resetConfirm)) return;
    setSavingId(branchId);
    setMessage(null);
    const result = await updateAdminBranchHours(branchId, {
      en: "",
      ar: "",
      fr: "",
      nl: "",
      tr: "",
    });
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.resetFailed });
      return;
    }
    publish(result.settings);
    setMessage({ kind: "success", text: copy.resetSuccess });
  }

  if (loading) {
    return (
      <section
        dir={rtl ? "rtl" : "ltr"}
        className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8"
      >
        <p className="text-sm text-light/50">{copy.loading}</p>
      </section>
    );
  }

  return (
    <section
      dir={rtl ? "rtl" : "ltr"}
      className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8"
    >
      <div className="mb-6 flex items-start gap-3">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} />
        <div>
          <h2 className="font-heading text-xl font-bold text-light">{copy.title}</h2>
          <p className="mt-1 max-w-2xl text-sm text-light/55">{copy.subtitle}</p>
        </div>
      </div>

      <p className="mb-8 text-xs text-light/45">{copy.help}</p>

      {message && (
        <p
          className={`mb-6 text-sm ${message.kind === "success" ? "text-emerald-400" : "text-red-400"}`}
        >
          {message.text}
        </p>
      )}

      <div className="space-y-10">
        {branches.map((branch) => {
          const draft = drafts[branch.id] ?? hoursDraftForBranch(branch, settings);
          const tab = activeTab[branch.id] ?? referenceLocale;
          const stored = hasStoredBranchHours(settings, branch.id);
          return (
            <div
              key={branch.id}
              className="rounded-xl border border-white/10 bg-black/20 p-5 md:p-6"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-lg font-semibold text-light">
                  {branch.name}
                </h3>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-light/40">
                  {stored ? copy.currentCustom : copy.currentFallback}
                </span>
              </div>

              <div className="mb-3 flex flex-wrap gap-1.5">
                {appLocales.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() =>
                      setActiveTab((prev) => ({ ...prev, [branch.id]: loc }))
                    }
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide transition ${
                      tab === loc
                        ? "bg-gold/15 text-gold ring-1 ring-gold/35"
                        : "text-light/45 hover:text-light/70"
                    }`}
                  >
                    {localeNames[loc]}
                  </button>
                ))}
              </div>

              <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-gold/70">
                {copy.hoursLabel} ({localeNames[tab]})
              </label>
              <textarea
                value={draft[tab] ?? ""}
                onChange={(e) => setDraftField(branch.id, tab, e.target.value)}
                rows={3}
                maxLength={512}
                placeholder={copy.hoursPlaceholder}
                className="mb-4 w-full resize-y rounded-lg border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-light outline-none transition focus:border-gold/40"
              />

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void translateBranch(branch.id)}
                  disabled={translatingId === branch.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-4 py-2 text-xs font-semibold text-light/75 transition hover:border-gold/30 hover:text-gold disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${translatingId === branch.id ? "animate-spin" : ""}`}
                  />
                  {translatingId === branch.id ? copy.translating : copy.translate}
                </button>
                <button
                  type="button"
                  onClick={() => void saveBranch(branch.id)}
                  disabled={savingId === branch.id}
                  className="rounded-lg border border-gold/40 bg-gold/10 px-5 py-2 text-sm font-semibold text-gold transition hover:bg-gold/20 disabled:opacity-50"
                >
                  {savingId === branch.id ? copy.saving : copy.save}
                </button>
                <button
                  type="button"
                  onClick={() => void resetBranch(branch.id)}
                  disabled={savingId === branch.id}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-light/55 transition hover:border-white/20 hover:text-light/80 disabled:opacity-50"
                >
                  {copy.reset}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
