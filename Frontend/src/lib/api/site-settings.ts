import type { Metadata } from "next";
import { getAdminToken } from "@/lib/admin/auth-storage";
import { getApiBaseUrl, apiAssetUrl } from "@/lib/api/base";
import { CACHE_TAGS, taggedFetchInit } from "@/lib/api/cache-tags";

export { apiAssetUrl } from "@/lib/api/base";

export const DEFAULT_BRAND_WORDMARK = "LUXE";

export type SiteSettings = {
  logo_url: string | null;
  logo_path: string | null;
  logo_filename: string | null;
  updated_at: string | null;
  /** Resolved word before the gold period; always non-empty from API. */
  brand_wordmark: string;
};

export const SITE_LOGO_UPDATED_EVENT = "luxe-site-logo-updated";
export const SITE_SETTINGS_UPDATED_EVENT = "luxe-site-settings-updated";

function normalizeBasePath(raw: string | undefined): string {
  const t = (raw ?? "").trim();
  if (!t) return "";
  return (t.startsWith("/") ? t : `/${t}`).replace(/\/+$/, "") || "";
}

export function withBasePath(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH)}${clean}`;
}

export function siteLogoSrc(settings: SiteSettings | null | undefined): string {
  const fromApi = apiAssetUrl(settings?.logo_url ?? settings?.logo_path);
  if (fromApi) {
    if (settings?.updated_at) {
      const sep = fromApi.includes("?") ? "&" : "?";
      return `${fromApi}${sep}v=${encodeURIComponent(settings.updated_at)}`;
    }
    return fromApi;
  }
  return withBasePath("/photo/logo.png");
}

/** Favicon / apple-touch-icon URLs from the instance logo (admin upload or bundled fallback). */
export function siteFaviconIcons(
  settings: SiteSettings | null | undefined,
): NonNullable<Metadata["icons"]> {
  const url = siteLogoSrc(settings);
  return {
    icon: [{ url, type: "image/png" }],
    apple: [{ url, type: "image/png" }],
    shortcut: url,
  };
}

export function siteBrandWordmark(settings: SiteSettings | null | undefined): string {
  const w = settings?.brand_wordmark?.trim();
  return w || DEFAULT_BRAND_WORDMARK;
}

async function readSettings(res: Response): Promise<SiteSettings | null> {
  if (!res.ok) return null;
  const data = (await res.json()) as Partial<SiteSettings>;
  const bm =
    typeof data.brand_wordmark === "string" && data.brand_wordmark.trim()
      ? data.brand_wordmark.trim()
      : DEFAULT_BRAND_WORDMARK;
  return {
    logo_url: data.logo_url ?? null,
    logo_path: data.logo_path ?? null,
    logo_filename: data.logo_filename ?? null,
    updated_at: data.updated_at ?? null,
    brand_wordmark: bm,
  };
}

export async function fetchPublicSiteSettings(): Promise<SiteSettings | null> {
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/settings/site`,
      taggedFetchInit(CACHE_TAGS.settings, CACHE_TAGS.layout),
    );
    return readSettings(res);
  } catch {
    return null;
  }
}

export async function fetchPublicSiteSettingsClient(): Promise<SiteSettings | null> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/settings/site`, {
      cache: "no-store",
    });
    return readSettings(res);
  } catch {
    return null;
  }
}

export async function fetchAdminSiteSettings(): Promise<SiteSettings | null> {
  const token = getAdminToken();
  if (!token) return null;
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/settings`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    return readSettings(res);
  } catch {
    return null;
  }
}

function errorDetail(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "detail" in data) {
    const detail = (data as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
}

export async function uploadAdminSiteLogo(
  file: File,
): Promise<{ ok: true; settings: SiteSettings } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  const fd = new FormData();
  fd.append("file", file);
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/settings/logo`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Upload failed") };
    }
    return { ok: true, settings: data as SiteSettings };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function deleteAdminSiteLogo(): Promise<
  { ok: true; settings: SiteSettings } | { ok: false; detail: string }
> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/settings/logo`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Delete failed") };
    }
    return { ok: true, settings: data as SiteSettings };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function updateAdminBrandWordmark(
  text: string,
): Promise<{ ok: true; settings: SiteSettings } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/settings/brand-wordmark`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Save failed") };
    }
    return { ok: true, settings: data as SiteSettings };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}
