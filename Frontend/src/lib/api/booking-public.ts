import { getApiBaseUrl } from "@/lib/api/base";

export type AvailabilityMap = Record<string, Record<string, boolean>>;

export async function fetchBookingAvailability(
  fromIsoDate: string,
  days = 14,
  durationMinutes = 30,
): Promise<AvailabilityMap | null> {
  try {
    const q = new URLSearchParams({
      from: fromIsoDate,
      days: String(days),
      duration: String(durationMinutes),
    });
    const res = await fetch(
      `${getApiBaseUrl()}/public/booking/availability?${q}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    return (await res.json()) as AvailabilityMap;
  } catch {
    return null;
  }
}

export type NearestSlotOutcome =
  | { ok: true; booking_date: string; time_slot: string }
  | {
      ok: false;
      reason: "no_slot" | "service_not_found" | "network" | "bad_response";
    };

export async function fetchNearestSlot(
  serviceId: string,
  fromIsoDate?: string,
  options?: { durationMinutes?: number; extraServiceIds?: string[] },
): Promise<NearestSlotOutcome> {
  try {
    const q = new URLSearchParams({ service_id: serviceId });
    if (fromIsoDate) q.set("from", fromIsoDate);
    if (options?.durationMinutes != null) {
      q.set("duration", String(options.durationMinutes));
    }
    for (const id of options?.extraServiceIds ?? []) {
      q.append("extra_service_id", id);
    }
    const res = await fetch(
      `${getApiBaseUrl()}/public/booking/nearest?${q}`,
      { cache: "no-store" },
    );
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }
    if (res.status === 404) {
      const detail =
        parsed &&
        typeof parsed === "object" &&
        parsed !== null &&
        "detail" in parsed
          ? String((parsed as { detail: unknown }).detail)
          : "";
      if (/slot|available/i.test(detail)) {
        return { ok: false, reason: "no_slot" };
      }
      return { ok: false, reason: "service_not_found" };
    }
    if (!res.ok) {
      return { ok: false, reason: "bad_response" };
    }
    const data = parsed as {
      found?: boolean;
      booking_date?: string;
      time_slot?: string;
    };
    if (!data.found) {
      return { ok: false, reason: "no_slot" };
    }
    if (!data.booking_date || !data.time_slot) {
      return { ok: false, reason: "bad_response" };
    }
    return {
      ok: true,
      booking_date: data.booking_date,
      time_slot: data.time_slot,
    };
  } catch {
    return { ok: false, reason: "network" };
  }
}

export async function createPublicBooking(body: {
  service_id: string;
  extra_service_ids?: string[];
  booking_date: string;
  time_slot: string;
}): Promise<
  | { ok: true; confirmation_code: string }
  | { ok: false; status: number; detail: string }
> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/public/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail =
        typeof data.detail === "string" ? data.detail : "Booking failed";
      return { ok: false, status: res.status, detail };
    }
    const confirmation_code = data.confirmation_code as string;
    if (!confirmation_code)
      return { ok: false, status: 500, detail: "Invalid response" };
    return { ok: true, confirmation_code };
  } catch {
    return { ok: false, status: 0, detail: "Network error" };
  }
}

export async function fetchPublicClosedDays(
  fromIsoDate: string,
  days = 60,
): Promise<string[]> {
  try {
    const q = new URLSearchParams({ from: fromIsoDate, days: String(days) });
    const res = await fetch(
      `${getApiBaseUrl()}/public/booking/closed-days?${q}`,
      { cache: "no-store" },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { dates?: string[] };
    return Array.isArray(data.dates) ? data.dates : [];
  } catch {
    return [];
  }
}
