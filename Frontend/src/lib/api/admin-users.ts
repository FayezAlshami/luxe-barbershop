import { getApiBaseUrl } from "@/lib/api/base";
import { getAdminToken } from "@/lib/admin/auth-storage";

export type AdminUserRow = {
  id: number;
  username: string;
  role: string;
};

export type AdminUsersFetchResult =
  | { ok: true; users: AdminUserRow[] }
  | { ok: false; status: number; detail: string };

export type AdminUserUpdateResult =
  | { ok: true; user: AdminUserRow }
  | { ok: false; status: number; detail: string };

export async function fetchAdminUsers(): Promise<AdminUsersFetchResult> {
  const token = getAdminToken();
  if (!token) return { ok: false, status: 0, detail: "No session token" };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/users`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) {
      let detail = res.statusText || "Request failed";
      try {
        const data = (await res.json()) as { detail?: unknown };
        if (typeof data.detail === "string") detail = data.detail;
      } catch {
        /* ignore */
      }
      return { ok: false, status: res.status, detail };
    }
    const users = (await res.json()) as AdminUserRow[];
    return { ok: true, users: Array.isArray(users) ? users : [] };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return { ok: false, status: 0, detail: msg };
  }
}

export async function patchAdminUser(
  id: number,
  body: { username?: string; password?: string },
): Promise<AdminUserUpdateResult> {
  const token = getAdminToken();
  if (!token) return { ok: false, status: 0, detail: "No session token" };
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/users/${id}`, {
      method: "PATCH",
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
      return { ok: false, status: res.status, detail };
    }
    const user = (await res.json()) as AdminUserRow;
    return { ok: true, user };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return { ok: false, status: 0, detail: msg };
  }
}
