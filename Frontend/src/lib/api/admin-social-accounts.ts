import { getAdminToken } from "@/lib/admin/auth-storage";
import { getApiBaseUrl } from "@/lib/api/base";
import type { PublicSocialAccount } from "@/types";

export type AdminSocialAccount = PublicSocialAccount & {
  created_at?: string | null;
};

function parseAccount(raw: unknown): AdminSocialAccount | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.platform !== "string") return null;
  return {
    id: o.id,
    branch_id: typeof o.branch_id === "string" ? o.branch_id : null,
    platform: o.platform,
    url: typeof o.url === "string" ? o.url : "",
    username: typeof o.username === "string" ? o.username : "",
    label: typeof o.label === "string" ? o.label : "",
    sort_order: typeof o.sort_order === "number" ? o.sort_order : 0,
    is_active: o.is_active !== false,
    created_at: typeof o.created_at === "string" ? o.created_at : null,
  };
}

function errorDetail(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "detail" in data) {
    const detail = (data as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
}

export async function fetchAdminSocialAccounts(
  branchId?: string | null,
): Promise<AdminSocialAccount[] | null> {
  const token = getAdminToken();
  if (!token) return null;
  const qs =
    branchId !== undefined && branchId !== null
      ? `?branch_id=${encodeURIComponent(branchId)}`
      : "";
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/social-accounts${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data)) return null;
    return data
      .map(parseAccount)
      .filter((a): a is AdminSocialAccount => a !== null);
  } catch {
    return null;
  }
}

export async function createAdminSocialAccount(body: {
  branch_id?: string | null;
  platform: string;
  url: string;
  username?: string;
  label?: string;
  sort_order?: number;
  is_active?: boolean;
}): Promise<
  { ok: true; account: AdminSocialAccount } | { ok: false; detail: string }
> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/social-accounts`, {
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
    const account = parseAccount(data);
    if (!account) return { ok: false, detail: "Invalid response" };
    return { ok: true, account };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function patchAdminSocialAccount(
  id: string,
  body: Partial<{
    branch_id: string | null;
    platform: string;
    url: string;
    username: string;
    label: string;
    sort_order: number;
    is_active: boolean;
  }>,
): Promise<
  { ok: true; account: AdminSocialAccount } | { ok: false; detail: string }
> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/social-accounts/${encodeURIComponent(id)}`,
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
    const account = parseAccount(data);
    if (!account) return { ok: false, detail: "Invalid response" };
    return { ok: true, account };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

export async function deleteAdminSocialAccount(
  id: string,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/social-accounts/${encodeURIComponent(id)}`,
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

export async function reorderAdminSocialAccounts(
  orderedIds: string[],
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const token = getAdminToken();
  if (!token) return { ok: false, detail: "No session token" };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/social-accounts/reorder`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ordered_ids: orderedIds }),
    });
    if (res.ok) return { ok: true };
    let detail = res.statusText || "Reorder failed";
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
