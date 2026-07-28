import { getApiBaseUrl } from "@/lib/api/base";
import { getAdminToken } from "@/lib/admin/auth-storage";

export type AdminAppointmentServiceSnapshot = {
  id: string;
  name: string;
  price: number;
  duration: number;
};

export type AdminAppointmentRow = {
  id: string;
  service_id: string | null;
  service_name?: string | null;
  /** All services on this booking (length > 1 for multi-service bookings). */
  services?: AdminAppointmentServiceSnapshot[] | null;
  booking_date: string;
  time_slot: string;
  confirmation_code: string;
  source: string;
  status: string;
  created_at: string;
};

export type AdminAppointmentsPage = {
  items: AdminAppointmentRow[];
  total: number;
  confirmed_count: number;
  cancelled_count: number;
};

export type AdminAppointmentsFetchResult =
  | { ok: true; page: AdminAppointmentsPage }
  | { ok: false; status: number; detail: string };

export async function fetchAdminAppointments(params?: {
  since?: string;
  booking_date?: string;
  date_from?: string;
  date_to?: string;
  code?: string;
  limit?: number;
  offset?: number;
}): Promise<AdminAppointmentsFetchResult> {
  const token = getAdminToken();
  if (!token) {
    return { ok: false, status: 0, detail: "No session token" };
  }
  const q = new URLSearchParams();
  if (params?.since) q.set("since", params.since);
  if (params?.booking_date) q.set("booking_date", params.booking_date);
  if (params?.date_from) q.set("date_from", params.date_from);
  if (params?.date_to) q.set("date_to", params.date_to);
  if (params?.code?.trim()) q.set("code", params.code.trim());
  if (params?.limit != null) q.set("limit", String(params.limit));
  if (params?.offset != null) q.set("offset", String(params.offset));
  const qs = q.toString();
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/appointments${qs ? `?${qs}` : ""}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      },
    );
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
    const data = (await res.json()) as {
      items?: AdminAppointmentRow[];
      total?: number;
      confirmed_count?: number;
      cancelled_count?: number;
    };
    const rawItems = Array.isArray(data.items) ? data.items : [];
    const items = rawItems.map((row) => ({
      ...row,
      service_name: row.service_name ?? "",
      services: row.services?.map((s) => ({
        ...s,
        name: s.name ?? "",
      })),
    }));
    return {
      ok: true,
      page: {
        items,
        total: typeof data.total === "number" ? data.total : items.length,
        confirmed_count:
          typeof data.confirmed_count === "number" ? data.confirmed_count : 0,
        cancelled_count:
          typeof data.cancelled_count === "number" ? data.cancelled_count : 0,
      },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return { ok: false, status: 0, detail: msg };
  }
}

export async function fetchNewAppointmentsCount(
  since: string,
): Promise<number | null> {
  const token = getAdminToken();
  if (!token) return null;
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/appointments/new-count?since=${encodeURIComponent(since)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const j = (await res.json()) as { count?: number };
    return typeof j.count === "number" ? j.count : null;
  } catch {
    return null;
  }
}

export async function cancelAdminAppointment(
  id: string,
): Promise<boolean> {
  const token = getAdminToken();
  if (!token) return false;
  try {
    const res = await fetch(`${getApiBaseUrl()}/admin/appointments/${id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "cancelled" }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
