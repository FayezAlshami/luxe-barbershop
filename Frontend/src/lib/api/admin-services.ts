import { getApiBaseUrl } from "@/lib/api/base";
import { getAdminToken } from "@/lib/admin/auth-storage";

export type AdminServiceRow = {
  id: string;
  slug: string;
  category: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  duration: number;
  image_url: string;
  image: string;
  popular: boolean;
  sort_order: number;
  is_active: boolean;
};

function normalizeServiceRow(row: AdminServiceRow & {
  slug?: string;
  name?: unknown;
  description?: unknown;
}): AdminServiceRow {
  return {
    ...row,
    slug: typeof row.slug === "string" ? row.slug : row.id,
    name: typeof row.name === "string" ? row.name : "",
    description: typeof row.description === "string" ? row.description : "",
  };
}

export async function fetchAdminServices(): Promise<AdminServiceRow[] | null> {
  const token = getAdminToken();
  if (!token) return null;
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/services`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as (AdminServiceRow & {
      slug?: string;
      name?: unknown;
      description?: unknown;
    })[];
    return rows.map(normalizeServiceRow);
  } catch {
    return null;
  }
}

export async function patchAdminService(
  id: string,
  body: Partial<{
    slug: string;
    price: number;
    duration: number;
    is_active: boolean;
    popular: boolean;
    sort_order: number;
    currency: string;
    category: string;
    name: string;
    description: string;
  }>,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/services/${id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (res.ok) return { ok: true };
    let detail = res.statusText || "Request failed";
    try {
      const data = (await res.json()) as { detail?: unknown };
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      /* ignore */
    }
    return { ok: false, detail };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return { ok: false, detail: msg };
  }
}

export async function deleteAdminService(
  id: string,
): Promise<{ ok: true } | { ok: false; detail: string; status: number }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token", status: 0 };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/services/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) return { ok: true };
    let detail = res.statusText || "Delete failed";
    try {
      const data = (await res.json()) as { detail?: unknown };
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      /* ignore */
    }
    return { ok: false, detail, status: res.status };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return { ok: false, detail: msg, status: 0 };
  }
}

const PLACEHOLDER_SERVICE_IMAGE =
  "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=800&q=80";

export function defaultNewServiceImageUrl(): string {
  return PLACEHOLDER_SERVICE_IMAGE;
}

export async function createAdminService(body: {
  slug: string;
  category: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  duration: number;
  image_url: string;
  popular?: boolean;
  sort_order?: number;
  is_active?: boolean;
}): Promise<
  | { ok: true; service: AdminServiceRow }
  | { ok: false; detail: string; status: number }
> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token", status: 0 };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/services`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      let detail = res.statusText || "Request failed";
      try {
        const data = (await res.json()) as { detail?: unknown };
        if (typeof data.detail === "string") detail = data.detail;
      } catch {
        /* ignore */
      }
      return { ok: false, detail, status: res.status };
    }
    const service = normalizeServiceRow(
      (await res.json()) as AdminServiceRow & {
        slug?: string;
        name?: unknown;
        description?: unknown;
      },
    );
    return { ok: true, service };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return { ok: false, detail: msg, status: 0 };
  }
}

export async function uploadAdminServiceImage(
  id: string,
  file: File,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  const fd = new FormData();
  fd.append("file", file);
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/services/${id}/image`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    if (res.ok) return { ok: true };
    let detail = res.statusText || "Upload failed";
    try {
      const data = (await res.json()) as { detail?: unknown };
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      /* ignore */
    }
    return { ok: false, detail };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return { ok: false, detail: msg };
  }
}
