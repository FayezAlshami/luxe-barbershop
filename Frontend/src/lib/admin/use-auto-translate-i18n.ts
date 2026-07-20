"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { I18nFormRecord } from "@/components/admin/ServiceLocaleFields";
import {
  translateAdminText,
  type TranslateContext,
} from "@/lib/api/admin-translate";
import { looksUntranslated } from "@/lib/admin/text-similarity";
import { locales } from "@/lib/i18n/config";
import type { Locale } from "@/types";

const DEBOUNCE_MS = 400;

type UseAutoTranslateI18nOptions = {
  names: I18nFormRecord;
  descriptions: I18nFormRecord;
  onNamesChange: (v: I18nFormRecord) => void;
  onDescriptionsChange: (v: I18nFormRecord) => void;
  referenceLocale: Locale;
  onTranslateError?: () => void;
};

function targetLocalesFor(
  sourceLocale: Locale,
  locked: Set<Locale>,
): Locale[] {
  return locales.filter((l) => l !== sourceLocale && !locked.has(l));
}

export function useAutoTranslateI18n({
  names,
  descriptions,
  onNamesChange,
  onDescriptionsChange,
  referenceLocale,
  onTranslateError,
}: UseAutoTranslateI18nOptions) {
  const [sourceLocale, setSourceLocale] = useState<Locale>(referenceLocale);
  const [nameLocked, setNameLocked] = useState<Set<Locale>>(() => new Set());
  const [descLocked, setDescLocked] = useState<Set<Locale>>(() => new Set());
  const [translatingName, setTranslatingName] = useState(false);
  const [translatingDesc, setTranslatingDesc] = useState(false);
  const [fixingAll, setFixingAll] = useState(false);

  const namesRef = useRef(names);
  const descriptionsRef = useRef(descriptions);
  const nameLockedRef = useRef(nameLocked);
  const descLockedRef = useRef(descLocked);
  const sourceLocaleRef = useRef(sourceLocale);
  const nameTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const descTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nameRequestRef = useRef(0);
  const descRequestRef = useRef(0);

  namesRef.current = names;
  descriptionsRef.current = descriptions;
  nameLockedRef.current = nameLocked;
  descLockedRef.current = descLocked;
  sourceLocaleRef.current = sourceLocale;

  const resetLocks = useCallback(() => {
    setNameLocked(new Set());
    setDescLocked(new Set());
  }, []);

  const nameSuspicious = useMemo(() => {
    const sourceText = names[sourceLocale] ?? "";
    const out = new Set<Locale>();
    for (const loc of locales) {
      if (loc === sourceLocale) continue;
      if (looksUntranslated(names[loc] ?? "", sourceText)) out.add(loc);
    }
    return out;
  }, [names, sourceLocale]);

  const descSuspicious = useMemo(() => {
    const sourceText = descriptions[sourceLocale] ?? "";
    const out = new Set<Locale>();
    for (const loc of locales) {
      if (loc === sourceLocale) continue;
      if (looksUntranslated(descriptions[loc] ?? "", sourceText)) out.add(loc);
    }
    return out;
  }, [descriptions, sourceLocale]);

  const runTranslate = useCallback(
    async (
      field: "name" | "description",
      text: string,
      source: Locale,
      locked: Set<Locale>,
      onlyLocales?: Locale[],
    ) => {
      const targets =
        onlyLocales ?? targetLocalesFor(source, locked);
      if (!targets.length) return;

      const context: TranslateContext =
        field === "name" ? "service_name" : "service_description";
      const requestId =
        field === "name"
          ? ++nameRequestRef.current
          : ++descRequestRef.current;

      if (field === "name") setTranslatingName(true);
      else setTranslatingDesc(true);

      const result = await translateAdminText({
        sourceLocale: source,
        text,
        context,
        targetLocales: targets,
      });

      if (field === "name") {
        if (requestId !== nameRequestRef.current) return;
        setTranslatingName(false);
      } else {
        if (requestId !== descRequestRef.current) return;
        setTranslatingDesc(false);
      }

      if (!result.ok) {
        onTranslateError?.();
        return;
      }

      const translations = result.translations;

      if (field === "name") {
        const next = { ...namesRef.current };
        for (const loc of targets) {
          if (translations[loc] !== undefined) next[loc] = translations[loc];
        }
        onNamesChange(next);
      } else {
        const next = { ...descriptionsRef.current };
        for (const loc of targets) {
          if (translations[loc] !== undefined) next[loc] = translations[loc];
        }
        onDescriptionsChange(next);
      }
    },
    [onDescriptionsChange, onNamesChange, onTranslateError],
  );

  const scheduleTranslate = useCallback(
    (field: "name" | "description", text: string) => {
      const timerRef = field === "name" ? nameTimerRef : descTimerRef;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const source = sourceLocaleRef.current;
        const locked =
          field === "name"
            ? nameLockedRef.current
            : descLockedRef.current;
        void runTranslate(field, text, source, locked);
      }, DEBOUNCE_MS);
    },
    [runTranslate],
  );

  const onSourceNameChange = useCallback(
    (text: string) => {
      const source = sourceLocaleRef.current;
      onNamesChange({ ...namesRef.current, [source]: text });
      scheduleTranslate("name", text);
    },
    [onNamesChange, scheduleTranslate],
  );

  const onSourceDescriptionChange = useCallback(
    (text: string) => {
      const source = sourceLocaleRef.current;
      onDescriptionsChange({ ...descriptionsRef.current, [source]: text });
      scheduleTranslate("description", text);
    },
    [onDescriptionsChange, scheduleTranslate],
  );

  const onNameLocaleEdit = useCallback(
    (loc: Locale, text: string) => {
      if (loc !== sourceLocaleRef.current) {
        setNameLocked((prev) => new Set(prev).add(loc));
        onNamesChange({ ...namesRef.current, [loc]: text });
        return;
      }
      onNamesChange({ ...namesRef.current, [loc]: text });
      scheduleTranslate("name", text);
    },
    [onNamesChange, scheduleTranslate],
  );

  const onDescriptionLocaleEdit = useCallback(
    (loc: Locale, text: string) => {
      if (loc !== sourceLocaleRef.current) {
        setDescLocked((prev) => new Set(prev).add(loc));
        onDescriptionsChange({ ...descriptionsRef.current, [loc]: text });
        return;
      }
      onDescriptionsChange({ ...descriptionsRef.current, [loc]: text });
      scheduleTranslate("description", text);
    },
    [onDescriptionsChange, scheduleTranslate],
  );

  const syncNameLocale = useCallback(
    (loc: Locale) => {
      setNameLocked((prev) => {
        const next = new Set(prev);
        next.delete(loc);
        return next;
      });
      const text = namesRef.current[sourceLocaleRef.current] ?? "";
      void runTranslate(
        "name",
        text,
        sourceLocaleRef.current,
        nameLockedRef.current,
        [loc],
      );
    },
    [runTranslate],
  );

  const syncDescriptionLocale = useCallback(
    (loc: Locale) => {
      setDescLocked((prev) => {
        const next = new Set(prev);
        next.delete(loc);
        return next;
      });
      const text = descriptionsRef.current[sourceLocaleRef.current] ?? "";
      void runTranslate(
        "description",
        text,
        sourceLocaleRef.current,
        descLockedRef.current,
        [loc],
      );
    },
    [runTranslate],
  );

  const retranslateAllSuspicious = useCallback(async (): Promise<boolean> => {
    const nameTargets = Array.from(nameSuspicious);
    const descTargets = Array.from(descSuspicious);
    if (!nameTargets.length && !descTargets.length) return false;

    setFixingAll(true);
    setNameLocked((prev) => {
      const next = new Set(prev);
      for (const loc of nameTargets) next.delete(loc);
      return next;
    });
    setDescLocked((prev) => {
      const next = new Set(prev);
      for (const loc of descTargets) next.delete(loc);
      return next;
    });

    const source = sourceLocaleRef.current;
    await Promise.all([
      nameTargets.length
        ? runTranslate(
            "name",
            namesRef.current[source] ?? "",
            source,
            nameLockedRef.current,
            nameTargets,
          )
        : Promise.resolve(),
      descTargets.length
        ? runTranslate(
            "description",
            descriptionsRef.current[source] ?? "",
            source,
            descLockedRef.current,
            descTargets,
          )
        : Promise.resolve(),
    ]);
    setFixingAll(false);
    return true;
  }, [nameSuspicious, descSuspicious, runTranslate]);

  useEffect(() => {
    return () => {
      if (nameTimerRef.current) clearTimeout(nameTimerRef.current);
      if (descTimerRef.current) clearTimeout(descTimerRef.current);
    };
  }, []);

  return {
    sourceLocale,
    setSourceLocale,
    nameLocked,
    descLocked,
    nameSuspicious,
    descSuspicious,
    translatingName,
    translatingDesc,
    translating: translatingName || translatingDesc,
    fixingAll,
    onSourceNameChange,
    onSourceDescriptionChange,
    onNameLocaleEdit,
    onDescriptionLocaleEdit,
    syncNameLocale,
    syncDescriptionLocale,
    retranslateAllSuspicious,
    resetLocks,
  };
}
