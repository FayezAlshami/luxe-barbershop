"use client";

import { CheckCircle2, X, XCircle } from "lucide-react";
import { useEffect } from "react";

type AdminToastProps = {
  message: string;
  variant: "success" | "error";
  onDismiss: () => void;
  durationMs?: number;
};

export function AdminToast({
  message,
  variant,
  onDismiss,
  durationMs = 4200,
}: AdminToastProps) {
  useEffect(() => {
    const t = window.setTimeout(onDismiss, durationMs);
    return () => clearTimeout(t);
  }, [durationMs, onDismiss]);

  const isOk = variant === "success";

  return (
    <div
      role="status"
      className="pointer-events-auto flex max-w-md items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl"
      style={{
        borderColor: isOk ? "rgba(52,211,153,0.35)" : "rgba(248,113,113,0.35)",
        background:
          "linear-gradient(145deg, rgba(18,18,18,0.98), rgba(12,12,12,0.99))",
        boxShadow: isOk
          ? "0 12px 40px rgba(16,185,129,0.12)"
          : "0 12px 40px rgba(239,68,68,0.1)",
      }}
    >
      {isOk ? (
        <CheckCircle2
          className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
          strokeWidth={2}
          aria-hidden
        />
      ) : (
        <XCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-red-400"
          strokeWidth={2}
          aria-hidden
        />
      )}
      <p className="flex-1 text-sm leading-snug text-light/90">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded p-1 text-light/40 transition hover:bg-white/10 hover:text-light"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function AdminToastViewport({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="pointer-events-none fixed bottom-6 left-1/2 z-[200] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-6 sm:translate-x-0"
      aria-live="polite"
    >
      {children}
    </div>
  );
}
