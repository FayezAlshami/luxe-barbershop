import { getApiBaseUrl } from "@/lib/api/base";
import { getAdminToken } from "@/lib/admin/auth-storage";

export type AnalyticsDayPoint = {
  date: string;
  bookings_count: number;
  revenue: number;
};

export type AnalyticsServicePopularity = {
  service_id: string | null;
  label: string;
  bookings_count: number;
};

export type AnalyticsPayload = {
  date_from: string;
  date_to: string;
  calendar_days: number;
  total_bookings: number;
  confirmed_count: number;
  cancelled_count: number;
  total_revenue: number;
  currency: string;
  avg_bookings_per_day: number;
  top_service: AnalyticsServicePopularity | null;
  series: AnalyticsDayPoint[];
  services: AnalyticsServicePopularity[];
};

export type AdminAnalyticsResult =
  | { ok: true; data: AnalyticsPayload }
  | { ok: false; status: number; detail: string };

export async function fetchAdminAnalytics(
  dateFrom: string,
  dateTo: string,
): Promise<AdminAnalyticsResult> {
  const token = getAdminToken();
  if (!token) {
    return { ok: false, status: 0, detail: "No session token" };
  }
  const q = new URLSearchParams({
    date_from: dateFrom,
    date_to: dateTo,
  });
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/admin/analytics?${q.toString()}`,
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
    const data = (await res.json()) as AnalyticsPayload;
    return { ok: true, data };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Network error";
    return { ok: false, status: 0, detail: msg };
  }
}
