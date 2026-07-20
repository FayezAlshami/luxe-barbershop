import { getApiBaseUrl } from "@/lib/api/base";

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

/**
 * WebSocket base for admin realtime. Browsers cannot upgrade `/api-ingest` through Next rewrites,
 * so when the API is path-based set `NEXT_PUBLIC_WS_URL` (e.g. ws://127.0.0.1:8000).
 */
const WS_PATH = "/admin/ws/appointments";

export function getAdminAppointmentsWsUrl(): string {
  const explicit = (process.env.NEXT_PUBLIC_WS_URL ?? "").trim();
  if (explicit) {
    const base = stripTrailingSlash(explicit);
    if (/^wss?:\/\//i.test(base)) {
      return base.endsWith(WS_PATH) ? base : `${base}${WS_PATH}`;
    }
    const ws = base
      .replace(/^https:\/\//i, "wss://")
      .replace(/^http:\/\//i, "ws://");
    return `${stripTrailingSlash(ws)}${WS_PATH}`;
  }

  const api = getApiBaseUrl();
  if (/^https?:\/\//i.test(api)) {
    const ws = api.replace(/^http/i, (m) =>
      m.toLowerCase() === "https" ? "wss" : "ws",
    );
    return `${ws}/admin/ws/appointments`;
  }

  if (typeof window !== "undefined") {
    const host =
      (process.env.NEXT_PUBLIC_WS_FALLBACK_HOST ?? "").trim() ||
      `${window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname}:8000`;
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    return `${proto}://${host}/admin/ws/appointments`;
  }

  const internal =
    (process.env.API_INTERNAL_URL ?? "").trim().replace(/\/$/, "") ||
    "http://127.0.0.1:8000";
  const ws = internal.replace(/^http/i, "ws");
  return `${ws}/admin/ws/appointments`;
}
