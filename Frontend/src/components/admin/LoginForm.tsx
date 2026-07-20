"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import { getApiBaseUrl } from "@/lib/api/base";
import { setAdminAuth } from "@/lib/admin/auth-storage";
import { defaultLocale } from "@/lib/i18n/config";
import type { Dictionary } from "@/types";

function formatApiErrorDetail(
  data: unknown,
  fallback: string,
): string {
  if (!data || typeof data !== "object" || !("detail" in data)) {
    return fallback;
  }
  const d = (data as { detail: unknown }).detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) {
    const parts = d
      .map((item) =>
        item && typeof item === "object" && "msg" in item
          ? String((item as { msg: string }).msg)
          : null,
      )
      .filter(Boolean);
    if (parts.length) return parts.join(" ");
  }
  return fallback;
}

export function LoginForm({
  login,
}: {
  login: Dictionary["admin"]["login"];
}) {
  const router = useRouter();
  const params = useParams();
  const locale =
    typeof params?.locale === "string" ? params.locale : defaultLocale;
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(formatApiErrorDetail(data, login.loginFailed));
        return;
      }
      if (!data.access_token) {
        setError(login.invalidResponse);
        return;
      }
      const role =
        data.role === "staff" ? "staff" : "admin";
      setAdminAuth(data.access_token, role);
      try {
        sessionStorage.setItem(
          "luxe_appt_baseline",
          new Date().toISOString(),
        );
      } catch {
        /* ignore */
      }
      const dest =
        role === "staff"
          ? `/${locale}/admin/dashboard/appointments`
          : `/${locale}/admin/dashboard`;
      router.push(dest);
      router.refresh();
    } catch (err) {
      const base = getApiBaseUrl();
      const extra =
        err instanceof Error && err.message ? ` (${err.message})` : "";
      setError(`${login.cannotReachApi} (${base || "…"})${extra}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md space-y-8 border border-gold/25 bg-gradient-to-b from-secondary-dark/50 to-primary-dark/90 p-8 shadow-[0_0_48px_rgba(198,167,106,0.08)]"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="relative h-24 w-24">
          <SiteLogoImage
            alt=""
            className="h-full w-full object-contain"
          />
        </div>
        <p className="text-center text-sm font-semibold tracking-wide text-gold/80">
          {login.badge}
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label
            htmlFor="admin-username"
            className="mb-1.5 block text-xs text-light/55"
          >
            {login.username}
          </label>
          <input
            id="admin-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full border border-white/10 bg-primary-dark px-3 py-2.5 text-sm text-light outline-none transition-colors focus:border-gold/40"
          />
        </div>
        <div>
          <label
            htmlFor="admin-password"
            className="mb-1.5 block text-xs text-light/55"
          >
            {login.password}
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-white/10 bg-primary-dark px-3 py-2.5 text-sm text-light outline-none transition-colors focus:border-gold/40"
          />
        </div>
      </div>

      {error && (
        <p className="text-center text-sm text-red-400/90" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full border border-gold/50 bg-gold/10 py-3 text-sm font-semibold text-gold transition-colors hover:bg-gold/20 disabled:opacity-50"
      >
        {loading ? login.signingIn : login.signIn}
      </button>

      <p className="text-center text-xs text-light/40">
        {login.publicSite}{" "}
        <a
          href={`/${locale}`}
          className="text-gold/75 underline-offset-2 hover:underline"
        >
          /{locale}
        </a>
      </p>
    </form>
  );
}
