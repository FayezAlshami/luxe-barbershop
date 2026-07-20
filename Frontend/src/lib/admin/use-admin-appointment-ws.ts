"use client";

import { useEffect, useRef } from "react";
import { getAdminToken } from "@/lib/admin/auth-storage";
import { getAdminAppointmentsWsUrl } from "@/lib/api/ws-url";

const PING_MS = 25_000;
const RECONNECT_MS = 4_000;

export type AppointmentCreatedPayload = {
  type: "appointment_created";
  id: string;
  service_id: string;
  booking_date: string;
  time_slot: string;
  confirmation_code: string;
  source: string;
};

function isAppointmentCreated(
  data: unknown,
): data is AppointmentCreatedPayload {
  if (!data || typeof data !== "object") return false;
  const o = data as Record<string, unknown>;
  return (
    o.type === "appointment_created" &&
    typeof o.id === "string" &&
    typeof o.service_id === "string"
  );
}

export function useAdminAppointmentWs(enabled: boolean) {
  const wsRef = useRef<WebSocket | null>(null);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    function clearTimers() {
      if (pingRef.current) {
        clearInterval(pingRef.current);
        pingRef.current = null;
      }
      if (reconnectRef.current) {
        clearTimeout(reconnectRef.current);
        reconnectRef.current = null;
      }
    }

    function connect() {
      const token = getAdminToken();
      if (!token) return;

      const base = getAdminAppointmentsWsUrl();
      const url = `${base}?token=${encodeURIComponent(token)}`;

      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          pingRef.current = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              try {
                ws.send("ping");
              } catch {
                /* ignore */
              }
            }
          }, PING_MS);
        };

        ws.onmessage = (ev) => {
          try {
            const data = JSON.parse(String(ev.data)) as unknown;
            if (isAppointmentCreated(data)) {
              window.dispatchEvent(
                new CustomEvent<AppointmentCreatedPayload>(
                  "luxe-appointment-created",
                  { detail: data },
                ),
              );
            }
          } catch {
            /* ignore non-json */
          }
        };

        ws.onclose = () => {
          clearTimers();
          wsRef.current = null;
          reconnectRef.current = setTimeout(connect, RECONNECT_MS);
        };

        ws.onerror = () => {
          try {
            ws.close();
          } catch {
            /* ignore */
          }
        };
      } catch {
        reconnectRef.current = setTimeout(connect, RECONNECT_MS);
      }
    }

    connect();

    return () => {
      clearTimers();
      if (wsRef.current) {
        try {
          wsRef.current.onclose = null;
          wsRef.current.close();
        } catch {
          /* ignore */
        }
        wsRef.current = null;
      }
    };
  }, [enabled]);
}
