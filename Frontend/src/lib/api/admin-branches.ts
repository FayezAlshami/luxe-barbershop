import { getAdminToken } from "@/lib/admin/auth-storage";
import { getApiBaseUrl } from "@/lib/api/base";
import { parsePublicBranch } from "@/lib/api/branches-public";
import type { PublicBranch } from "@/types";
import type { OperatingHourDay } from "@/types";
import type { WeeklyHoursPayloadDay } from "@/lib/branch-hours";

export type AdminBranch = PublicBranch & {
  is_active: boolean;
  sort_order: number;
  created_at?: string | null;
  hero_image_path?: string | null;
};

function parseAdminBranch(raw: unknown): AdminBranch | null {
  const base = parsePublicBranch(raw);
  if (!base) return null;
  const o = raw as Record<string, unknown>;
  return {
    ...base,
    is_active: o.is_active !== false,
    sort_order: typeof o.sort_order === "number" ? o.sort_order : 0,
    created_at: typeof o.created_at === "string" ? o.created_at : null,
    hero_image_path:
      typeof o.hero_image_path === "string" ? o.hero_image_path : null,
  };
}

function errorDetail(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "detail" in data) {
    const detail = (data as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
}

export async function fetchAdminBranches(): Promise<AdminBranch[] | null> {
  const token = getAdminToken();
  if (!token) return null;
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/branches`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data)) return null;
    return data
      .map(parseAdminBranch)
      .filter((b): b is AdminBranch => b !== null);
  } catch {
    return null;
  }
}

export async function createAdminBranch(body: {
  slug: string;
  name: string;
  address: string;
  city: string;
  map_url?: string;
  phone_1?: string;
  phone_1_type?: string;
  phone_2?: string;
  phone_2_type?: string;
  whatsapp_slot?: 1 | 2 | null;
  footer_primary_slot?: 1 | 2 | null;
  is_active?: boolean;
  sort_order?: number;
}): Promise<{ ok: true; branch: AdminBranch } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/branches`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Create failed") };
    }
    const branch = parseAdminBranch(data);
    if (!branch) return { ok: false, detail: "Invalid response" };
    return { ok: true, branch };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function patchAdminBranch(
  uuid: string,
  body: Record<string, unknown>,
): Promise<{ ok: true; branch: AdminBranch } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/branches/${encodeURIComponent(uuid)}`,
      {
        method: "PATCH",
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
    const branch = parseAdminBranch(data);
    if (!branch) return { ok: false, detail: "Invalid response" };
    return { ok: true, branch };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function deleteAdminBranch(
  uuid: string,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/branches/${encodeURIComponent(uuid)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    if (res.ok) return { ok: true };
    let detail = res.statusText || "Delete failed";
    try {
      const data = await res.json();
      detail = errorDetail(data, detail);
    } catch {
      /* ignore */
    }
    return { ok: false, detail };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function updateAdminBranchHours(
  uuid: string,
  days: WeeklyHoursPayloadDay[],
): Promise<
  | { ok: true; operating_hours: OperatingHourDay[]; hours_display: string }
  | { ok: false; detail: string }
> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/branches/${encodeURIComponent(uuid)}/hours`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ days }),
      },
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Save failed") };
    }
    const hours = Array.isArray(data?.operating_hours) ? data.operating_hours : days;
    return {
      ok: true,
      operating_hours: hours as OperatingHourDay[],
      hours_display:
        typeof data?.hours_display === "string" ? data.hours_display : "",
    };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function uploadAdminBranchHeroImage(
  uuid: string,
  file: File,
): Promise<{ ok: true; branch: AdminBranch } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  const fd = new FormData();
  fd.append("file", file);
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/branches/${encodeURIComponent(uuid)}/hero-image`,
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
    const branch = parseAdminBranch(data);
    if (!branch) return { ok: false, detail: "Invalid response" };
    return { ok: true, branch };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function deleteAdminBranchHeroImage(
  uuid: string,
): Promise<{ ok: true; branch: AdminBranch } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/branches/${encodeURIComponent(uuid)}/hero-image`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, detail: errorDetail(data, res.statusText || "Delete failed") };
    }
    const branch = parseAdminBranch(data);
    if (!branch) return { ok: false, detail: "Invalid response" };
    return { ok: true, branch };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}
