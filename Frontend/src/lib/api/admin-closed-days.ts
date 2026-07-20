import { getApiBaseUrl } from "@/lib/api/base";
import { getAdminToken } from "@/lib/admin/auth-storage";

export type ClosedDayRow = {
  closed_date: string;
  label: string;
  created_at: string;
};

function authHeaders(): HeadersInit | null {
  const token = getAdminToken();
  if (!token) return null;
  return { Authorization: `Bearer ${token}` };
}

export async function fetchAdminClosedDays(params?: {
  from?: string;
  to?: string;
}): Promise<
  | { ok: true; items: ClosedDayRow[] }
  | { ok: false; status: number; detail: string }
> {
  const headers = authHeaders();
  if (!headers) {
    return { ok: false, status: 0, detail: "No session token" };
  }
  const q = new URLSearchParams();
  if (params?.from) q.set("from", params.from);
  if (params?.to) q.set("to", params.to);
  const suffix = q.toString() ? `?${q}` : "";
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/closed-days${suffix}`, {
      headers,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail =
        typeof data.detail === "string" ? data.detail : "Request failed";
      return { ok: false, status: res.status, detail };
    }
    const items = Array.isArray(data.items) ? (data.items as ClosedDayRow[]) : [];
    return { ok: true, items };
  } catch {
    return { ok: false, status: 0, detail: "Network error" };
  }
}

export async function addAdminClosedDay(body: {
  closed_date: string;
  label?: string;
}): Promise<
  | { ok: true; item: ClosedDayRow }
  | { ok: false; status: number; detail: string }
> {
  const headers = authHeaders();
  if (!headers) {
    return { ok: false, status: 0, detail: "No session token" };
  }
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/closed-days`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail =
        typeof data.detail === "string" ? data.detail : "Request failed";
      return { ok: false, status: res.status, detail };
    }
    return { ok: true, item: data as ClosedDayRow };
  } catch {
    return { ok: false, status: 0, detail: "Network error" };
  }
}

export async function deleteAdminClosedDay(
  closedDate: string,
): Promise<{ ok: true } | { ok: false; status: number; detail: string }> {
  const headers = authHeaders();
  if (!headers) {
    return { ok: false, status: 0, detail: "No session token" };
  }
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/closed-days/${closedDate}`,
      { method: "DELETE", headers },
    );
    if (res.status === 204) return { ok: true };
    const data = await res.json().catch(() => ({}));
    const detail =
      typeof data.detail === "string" ? data.detail : "Request failed";
    return { ok: false, status: res.status, detail };
  } catch {
    return { ok: false, status: 0, detail: "Network error" };
  }
}