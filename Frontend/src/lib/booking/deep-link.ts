import type { Locale } from "@/types";

export const BOOKING_SERVICE_PARAM = "service";

export function bookingUrlWithService(locale: Locale, serviceId: string): string {
  const params = new URLSearchParams({ [BOOKING_SERVICE_PARAM]: serviceId });
  return `/${locale}?${params.toString()}#booking`;
}
