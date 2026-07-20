"use client";

import { useEffect } from "react";
import { useSiteLogo } from "@/lib/site-logo-client";
import type { SiteSettings } from "@/lib/api/site-settings";

type Props = {
  initialSettings?: SiteSettings | null;
};

function upsertLink(rel: string, href: string) {
  const selector = `link[rel="${rel}"]`;
  let el = document.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.href = href;
  el.type = "image/png";
}

/** Keeps tab favicon in sync with the per-instance site logo (including after admin upload). */
export function SiteFaviconSync({ initialSettings }: Props) {
  const href = useSiteLogo(initialSettings);

  useEffect(() => {
    upsertLink("icon", href);
    upsertLink("apple-touch-icon", href);
    upsertLink("shortcut icon", href);
  }, [href]);

  return null;
}
