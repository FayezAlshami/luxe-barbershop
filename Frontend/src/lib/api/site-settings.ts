import type { Metadata } from "next";
import { getAdminToken } from "@/lib/admin/auth-storage";
import { getApiBaseUrl, apiAssetUrl } from "@/lib/api/base";

export { apiAssetUrl } from "@/lib/api/base";

import { parseBranchContactMap, type BranchContactRecord } from "@/lib/branch-contact";
import { parseBranchHoursMap, type BranchHoursRecord } from "@/lib/branch-hours";
import type { Branch } from "@/types";

export const DEFAULT_BRAND_WORDMARK = "LUXE";

export type { BranchContactRecord };
export type { BranchHoursRecord };

export type BranchSocialOverride = {
  instagram: string | null;
  facebook: string | null;
};

export type SiteSettings = {
  logo_url: string | null;
  logo_path: string | null;
  logo_filename: string | null;
  updated_at: string | null;
  branch_section_images: Record<string, string | null>;
  /** Resolved word before the gold period; always non-empty from API. */
  brand_wordmark: string;
  /** Server-stored URL overrides per branch; null field = use bundled default in branches.ts */
  branch_social_links: Record<string, BranchSocialOverride>;
  branch_contact: Record<string, BranchContactRecord>;
  branch_hours: Record<string, Partial<BranchHoursRecord>>;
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

function parseBranchSocialLinks(raw: unknown): Record<string, BranchSocialOverride> {
  const out: Record<string, BranchSocialOverride> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [bid, v] of Object.entries(raw)) {
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const o = v as Record<string, unknown>;
    out[bid] = {
      instagram:
        typeof o.instagram === "string" && o.instagram.trim() ? o.instagram.trim() : null,
      facebook:
        typeof o.facebook === "string" && o.facebook.trim() ? o.facebook.trim() : null,
    };
  }
  return out;
}

export function branchSocialUrls(
  branch: Branch,
  settings: SiteSettings | null | undefined,
): { instagramUrl: string; facebookUrl: string } {
  const o = settings?.branch_social_links?.[branch.id];
  return {
    instagramUrl: (o?.instagram && o.instagram.trim()) || branch.instagramUrl,
    facebookUrl: (o?.facebook && o.facebook.trim()) || branch.facebookUrl,
  };
}

async function readSettings(res: Response): Promise<SiteSettings | null> {
  if (!res.ok) return null;
  const data = (await res.json()) as Partial<SiteSettings>;
  const branchRaw = data.branch_section_images;
  const branch_section_images: Record<string, string | null> =
    branchRaw && typeof branchRaw === "object" && !Array.isArray(branchRaw)
      ? Object.fromEntries(
          Object.entries(branchRaw).map(([k, v]) => [
            k,
            typeof v === "string" ? v : null,
          ]),
        )
      : {};
  const bm =
    typeof data.brand_wordmark === "string" && data.brand_wordmark.trim()
      ? data.brand_wordmark.trim()
      : DEFAULT_BRAND_WORDMARK;
  const branch_social_links = parseBranchSocialLinks(data.branch_social_links);
  const branch_contact = parseBranchContactMap(data.branch_contact);
  const branch_hours = parseBranchHoursMap(data.branch_hours);
  return {
    logo_url: data.logo_url ?? null,
    logo_path: data.logo_path ?? null,
    logo_filename: data.logo_filename ?? null,
    updated_at: data.updated_at ?? null,
    branch_section_images,
    brand_wordmark: bm,
    branch_social_links,
    branch_contact,
    branch_hours,
  };
}

export async function updateAdminBranchContact(
  branchId: string,
  body: {
    phone_1: string;
    phone_1_type: string;
    phone_2: string;
    phone_2_type: string;
    whatsapp_slot: 1 | 2 | null;
    footer_primary_slot: 1 | 2 | null;
  },
): Promise<{ ok: true; settings: SiteSettings } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/settings/branch-contact/${encodeURIComponent(branchId)}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      let detail = res.statusText || "Save failed";
      try {
        const data = await res.json();
        detail = errorDetail(data, detail);
      } catch {
        /* ignore */
      }
      return { ok: false, detail };
    }
    const settings = await readSettings(res);
    if (!settings) return { ok: false, detail: "Invalid response" };
    return { ok: true, settings };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function fetchPublicSiteSettings(): Promise<SiteSettings | null> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/settings/site`, {
      cache: "no-store",
    });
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

export async function uploadAdminBranchSectionImage(
  branchId: string,
  file: File,
): Promise<{ ok: true; settings: SiteSettings } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  const fd = new FormData();
  fd.append("file", file);
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/settings/branch-section/${encodeURIComponent(branchId)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      },
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Upload failed") };
    }
    return { ok: true, settings: data as SiteSettings };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function deleteAdminBranchSectionImage(
  branchId: string,
): Promise<{ ok: true; settings: SiteSettings } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/settings/branch-section/${encodeURIComponent(branchId)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      },
    );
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

export async function updateAdminBranchSocial(
  branchId: string,
  body: { instagram: string; facebook: string },
): Promise<{ ok: true; settings: SiteSettings } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/settings/branch-social/${encodeURIComponent(branchId)}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Save failed") };
    }
    return { ok: true, settings: data as SiteSettings };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function updateAdminBranchHours(
  branchId: string,
  body: BranchHoursRecord,
): Promise<{ ok: true; settings: SiteSettings } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/settings/branch-hours/${encodeURIComponent(branchId)}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Save failed") };
    }
    return { ok: true, settings: data as SiteSettings };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}
