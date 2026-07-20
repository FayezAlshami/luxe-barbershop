"use client";

import { useEffect, useState } from "react";
import {
  fetchPublicSiteSettingsClient,
  siteLogoSrc,
  SITE_LOGO_UPDATED_EVENT,
  SITE_SETTINGS_UPDATED_EVENT,
  siteBrandWordmark,
  type SiteSettings,
} from "@/lib/api/site-settings";

export function useSiteLogo(initialSettings?: SiteSettings | null): string {
  const [settings, setSettings] = useState<SiteSettings | null>(
    initialSettings ?? null,
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const next = await fetchPublicSiteSettingsClient();
      if (!cancelled && next) setSettings(next);
    }
    void load();

    function onUpdated(event: Event) {
      const detail = (event as CustomEvent<SiteSettings>).detail;
      if (detail) setSettings(detail);
      else void load();
    }

    window.addEventListener(SITE_LOGO_UPDATED_EVENT, onUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener(SITE_LOGO_UPDATED_EVENT, onUpdated);
    };
  }, []);

  return siteLogoSrc(settings);
}

export function useSiteBrandWordmark(initialSettings?: SiteSettings | null): string {
  const [settings, setSettings] = useState<SiteSettings | null>(
    initialSettings ?? null,
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const next = await fetchPublicSiteSettingsClient();
      if (!cancelled && next) setSettings(next);
    }
    void load();

    function onUpdated(event: Event) {
      const detail = (event as CustomEvent<SiteSettings>).detail;
      if (detail) setSettings(detail);
      else void load();
    }

    window.addEventListener(SITE_LOGO_UPDATED_EVENT, onUpdated);
    window.addEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener(SITE_LOGO_UPDATED_EVENT, onUpdated);
      window.removeEventListener(SITE_SETTINGS_UPDATED_EVENT, onUpdated);
    };
  }, []);

  return siteBrandWordmark(settings);
}
