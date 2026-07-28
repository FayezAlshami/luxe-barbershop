export const BOOKING_SERVICE_PARAM = "service";

export function bookingUrlWithService(serviceId: string): string {
  const params = new URLSearchParams({ [BOOKING_SERVICE_PARAM]: serviceId });
  return `/?${params.toString()}#booking`;
}
