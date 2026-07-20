"use client";

import { AlertTriangle, Lock, RefreshCw, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAutoTranslateI18n } from "@/lib/admin/use-auto-translate-i18n";
import { locales, localeNames } from "@/lib/i18n/config";
import type { Locale } from "@/types";

export type I18nFormRecord = Record<Locale, string>;

type AutoTranslateLocaleFieldsProps = {
  names: I18nFormRecord;
  descriptions: I18nFormRecord;
  onNamesChange: (v: I18nFormRecord) => void;
  onDescriptionsChange: (v: I18nFormRecord) => void;
  referenceLocale: Locale;
  nameLabel: string;
  descriptionLabel: string;
  translationsHeading: string;
  sourceLanguageLabel: string;
  autoTranslating: string;
  translationsEditable: string;
  syncFromSource: string;
  lockedHint: string;
  suspiciousHint: string;
  fixAllTranslations: string;
  fixingAllTranslations: string;
  onTranslateError?: () => void;
  onFixAllResult?: (fixedSomething: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
  formKey?: string;
};

export function AutoTranslateLocaleFields({
  names,
  descriptions,
  onNamesChange,
  onDescriptionsChange,
  referenceLocale,
  nameLabel,
  descriptionLabel,
  translationsHeading,
  sourceLanguageLabel,
  autoTranslating,
  translationsEditable,
  syncFromSource,
  lockedHint,
  suspiciousHint,
  fixAllTranslations,
  fixingAllTranslations,
  onTranslateError,
  onFixAllResult,
  onBusyChange,
  formKey,
}: AutoTranslateLocaleFieldsProps) {
  const [tab, setTab] = useState<Locale>(referenceLocale);

  const {
    sourceLocale,
    setSourceLocale,
    nameLocked,
    descLocked,
    nameSuspicious,
    descSuspicious,
    translating,
    fixingAll,
    onSourceNameChange,
    onSourceDescriptionChange,
    onNameLocaleEdit,
    onDescriptionLocaleEdit,
    syncNameLocale,
    syncDescriptionLocale,
    retranslateAllSuspicious,
    resetLocks,
  } = useAutoTranslateI18n({
    names,
    descriptions,
    onNamesChange,
    onDescriptionsChange,
    referenceLocale,
    onTranslateError,
  });

  const hasSuspicious = nameSuspicious.size > 0 || descSuspicious.size > 0;
  const busy = translating || fixingAll;

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  useEffect(() => {
    resetLocks();
    setTab(referenceLocale);
  }, [formKey, referenceLocale, resetLocks]);

  useEffect(() => {
    setTab((prev) => (prev === sourceLocale ? sourceLocale : prev));
  }, [sourceLocale]);

  const nameLockedForTab = tab !== sourceLocale && nameLocked.has(tab);
  const descLockedForTab = tab !== sourceLocale && descLocked.has(tab);
  const nameSuspiciousForTab = tab !== sourceLocale && nameSuspicious.has(tab);
  const descSuspiciousForTab = tab !== sourceLocale && descSuspicious.has(tab);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-gold/55">
          {translationsHeading}
        </p>
        <div className="flex items-center gap-3">
          {translating || fixingAll ? (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-gold/75">
              <RefreshCw className="h-3 w-3 animate-spin" aria-hidden />
              {fixingAll ? fixingAllTranslations : autoTranslating}
            </span>
          ) : null}
          {hasSuspicious ? (
            <button
              type="button"
              disabled={fixingAll}
              onClick={async () => {
                const fixed = await retranslateAllSuspicious();
                onFixAllResult?.(fixed);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300 transition hover:bg-amber-400/18 disabled:opacity-50"
            >
              <Wand2 className="h-3 w-3" aria-hidden />
              {fixAllTranslations}
            </button>
          ) : null}
        </div>
      </div>

      <label className="block max-w-xs">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
          {sourceLanguageLabel}
        </span>
        <select
          value={sourceLocale}
          onChange={(e) => setSourceLocale(e.target.value as Locale)}
          className="w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40"
        >
          {locales.map((loc) => (
            <option key={loc} value={loc}>
              {localeNames[loc]}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
          {nameLabel} ({localeNames[sourceLocale]})
        </span>
        <input
          type="text"
          value={names[sourceLocale] ?? ""}
          onChange={(e) => onSourceNameChange(e.target.value)}
          className="w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
          {descriptionLabel} ({localeNames[sourceLocale]})
        </span>
        <textarea
          value={descriptions[sourceLocale] ?? ""}
          onChange={(e) => onSourceDescriptionChange(e.target.value)}
          rows={3}
          className="w-full resize-y rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20"
        />
      </label>

      <div className="space-y-3 border-t border-white/[0.06] pt-4">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-light/45">
          {translationsEditable}
        </p>
        <div className="flex flex-wrap gap-2">
          {locales.map((loc) => {
            const active = tab === loc;
            const isSource = loc === sourceLocale;
            const isLocked =
              !isSource && (nameLocked.has(loc) || descLocked.has(loc));
            const isSuspicious =
              !isSource && (nameSuspicious.has(loc) || descSuspicious.has(loc));
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setTab(loc)}
                title={isSuspicious ? suspiciousHint : undefined}
                className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-gold/45 bg-gold/[0.14] text-gold"
                    : isSuspicious
                      ? "border-amber-400/35 bg-amber-400/[0.08] text-amber-300/90 hover:border-amber-400/50"
                      : "border-white/12 bg-[#0a0a0a] text-light/55 hover:border-gold/25 hover:text-light/75"
                }`}
              >
                {localeNames[loc]}
                {isSource ? (
                  <span className="text-[9px] font-normal opacity-70">•</span>
                ) : null}
                {isSuspicious ? (
                  <AlertTriangle className="h-3 w-3 opacity-80" aria-hidden />
                ) : isLocked ? (
                  <Lock className="h-3 w-3 opacity-70" aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>

        {tab !== sourceLocale &&
        (nameLockedForTab ||
          descLockedForTab ||
          nameSuspiciousForTab ||
          descSuspiciousForTab) ? (
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[10px] ${
                nameSuspiciousForTab || descSuspiciousForTab
                  ? "text-amber-300/80"
                  : "text-light/40"
              }`}
            >
              {nameSuspiciousForTab || descSuspiciousForTab
                ? suspiciousHint
                : lockedHint}
            </span>
            {nameLockedForTab || nameSuspiciousForTab ? (
              <button
                type="button"
                onClick={() => syncNameLocale(tab)}
                className="inline-flex items-center gap-1 rounded-lg border border-gold/30 bg-gold/[0.08] px-2.5 py-1 text-[10px] font-semibold text-gold transition hover:bg-gold/[0.14]"
              >
                <RefreshCw className="h-3 w-3" aria-hidden />
                {syncFromSource} ({nameLabel})
              </button>
            ) : null}
            {descLockedForTab || descSuspiciousForTab ? (
              <button
                type="button"
                onClick={() => syncDescriptionLocale(tab)}
                className="inline-flex items-center gap-1 rounded-lg border border-gold/30 bg-gold/[0.08] px-2.5 py-1 text-[10px] font-semibold text-gold transition hover:bg-gold/[0.14]"
              >
                <RefreshCw className="h-3 w-3" aria-hidden />
                {syncFromSource} ({descriptionLabel})
              </button>
            ) : null}
          </div>
        ) : null}

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
            {nameLabel} ({localeNames[tab]})
          </span>
          <input
            type="text"
            value={names[tab] ?? ""}
            onChange={(e) => onNameLocaleEdit(tab, e.target.value)}
            className="w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
            {descriptionLabel} ({localeNames[tab]})
          </span>
          <textarea
            value={descriptions[tab] ?? ""}
            onChange={(e) => onDescriptionLocaleEdit(tab, e.target.value)}
            rows={3}
            className="w-full resize-y rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20"
          />
        </label>
      </div>
    </div>
  );
}

export function emptyI18nForm(): I18nFormRecord {
  const o = {} as I18nFormRecord;
  for (const l of locales) o[l] = "";
  return o;
}

export function i18nFromRow(record: Record<string, string>): I18nFormRecord {
  const o = {} as I18nFormRecord;
  for (const l of locales) o[l] = record[l] ?? "";
  return o;
}

export function i18nToPayload(record: I18nFormRecord): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of locales) out[l] = record[l] ?? "";
  return out;
}

export function hasNonEmptyName(record: I18nFormRecord): boolean {
  return locales.some((l) => (record[l] ?? "").trim().length > 0);
}
