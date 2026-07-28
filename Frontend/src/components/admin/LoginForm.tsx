"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  User,
} from "lucide-react";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import { getApiBaseUrl } from "@/lib/api/base";
import { setAdminAuth } from "@/lib/admin/auth-storage";
import type { SiteText } from "@/types";

const REMEMBER_USERNAME_KEY = "luxe_admin_remember_username";
const REMEMBER_ME_KEY = "luxe_admin_remember_me";

function formatApiErrorDetail(data: unknown, fallback: string): string {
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

const inputClass =
  "w-full rounded-xl border border-white/10 bg-primary-dark/80 py-3.5 text-[15px] text-light placeholder:text-light/30 outline-none transition-all duration-200 hover:border-white/15 focus:border-gold/50 focus:ring-2 focus:ring-gold/20 disabled:cursor-not-allowed disabled:opacity-60";

export function LoginForm({
  login,
}: {
  login: SiteText["admin"]["login"];
}) {
  const router = useRouter();
  const formId = useId();
  const usernameId = `${formId}-username`;
  const passwordId = `${formId}-password`;
  const rememberId = `${formId}-remember`;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const savedRemember = localStorage.getItem(REMEMBER_ME_KEY) === "1";
      const savedUsername = localStorage.getItem(REMEMBER_USERNAME_KEY) ?? "";
      if (savedRemember && savedUsername) {
        setRememberMe(true);
        setUsername(savedUsername);
      }
    } catch {
      /* ignore */
    }
  }, []);

  function persistRememberMe(user: string, remember: boolean) {
    try {
      if (remember && user.trim()) {
        localStorage.setItem(REMEMBER_ME_KEY, "1");
        localStorage.setItem(REMEMBER_USERNAME_KEY, user.trim());
      } else {
        localStorage.removeItem(REMEMBER_ME_KEY);
        localStorage.removeItem(REMEMBER_USERNAME_KEY);
      }
    } catch {
      /* ignore */
    }
  }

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
      const role = data.role === "staff" ? "staff" : "admin";
      setAdminAuth(data.access_token, role);
      persistRememberMe(username, rememberMe);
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
          ? "/admin/dashboard/appointments"
          : "/admin/dashboard";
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

  const canSubmit = username.trim().length > 0 && password.length > 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:gap-7">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full rounded-2xl border border-gold/20 bg-[#161616]/90 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.55),0_0_0_1px_rgba(198,167,106,0.06)] backdrop-blur-md sm:p-9"
        aria-labelledby={`${formId}-title`}
      >
        {/* Header */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="relative mb-5 flex h-[88px] w-[88px] items-center justify-center rounded-2xl border border-gold/15 bg-primary-dark/60 p-3 shadow-[0_0_40px_rgba(198,167,106,0.08)] sm:h-[96px] sm:w-[96px]">
            <SiteLogoImage
              alt=""
              className="h-full w-full object-contain drop-shadow-[0_2px_12px_rgba(198,167,106,0.15)]"
            />
          </div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.32em] text-gold/70">
            {login.badge}
          </p>
          <h1
            id={`${formId}-title`}
            className="font-heading text-2xl font-bold tracking-tight text-light sm:text-[1.65rem]"
          >
            {login.title}
          </h1>
          <p className="mt-2.5 max-w-[320px] text-sm leading-relaxed text-light/55">
            {login.welcome}
          </p>
        </div>

        {/* Fields */}
        <div className="space-y-5">
          <div>
            <label
              htmlFor={usernameId}
              className="mb-2 block text-sm font-medium text-light/80"
            >
              {login.username}
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-light/35"
                aria-hidden
              />
              <input
                id={usernameId}
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                className={`${inputClass} pl-11 pr-4`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={passwordId}
              className="mb-2 block text-sm font-medium text-light/80"
            >
              {login.password}
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-light/35"
                aria-hidden
              />
              <input
                id={passwordId}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className={`${inputClass} pl-11 pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                disabled={loading}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-light/45 transition-colors hover:bg-white/5 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                aria-label={showPassword ? login.hidePassword : login.showPassword}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff className="h-[18px] w-[18px]" />
                ) : (
                  <Eye className="h-[18px] w-[18px]" />
                )}
              </button>
            </div>
          </div>

          <label
            htmlFor={rememberId}
            className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-light/65"
          >
            <input
              id={rememberId}
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={loading}
              className="h-4 w-4 rounded border-white/20 bg-primary-dark accent-[#c6a76a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            />
            {login.rememberMe}
          </label>
        </div>

        {/* Error */}
        {error && (
          <div
            className="mt-5 flex items-start gap-3 rounded-xl border border-red-400/25 bg-red-950/30 px-4 py-3.5"
            role="alert"
            aria-live="polite"
          >
            <AlertCircle className="mt-0.5 h-[18px] w-[18px] shrink-0 text-red-400/90" />
            <p className="text-sm leading-relaxed text-red-200/90">{error}</p>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading || !canSubmit}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gradient-to-b from-[#d4b882] via-[#c6a76a] to-[#a8894e] py-3.5 text-sm font-semibold tracking-wide text-primary-dark shadow-[0_4px_24px_rgba(198,167,106,0.25)] transition-all duration-200 hover:border-gold/60 hover:from-[#dfc590] hover:via-[#d0b478] hover:to-[#b89558] hover:shadow-[0_6px_28px_rgba(198,167,106,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#161616] active:scale-[0.99] disabled:cursor-not-allowed disabled:border-gold/20 disabled:from-gold/25 disabled:via-gold/20 disabled:to-gold/15 disabled:text-primary-dark/50 disabled:shadow-none"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              {login.signingIn}
            </>
          ) : (
            login.signIn
          )}
        </button>
      </form>

      {/* Public site link */}
      <Link
        href="/"
        className="group inline-flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.03] px-4 py-2.5 text-sm text-light/55 transition-all duration-200 hover:border-gold/25 hover:bg-gold/[0.06] hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
      >
        <ArrowLeft
          className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
          aria-hidden
        />
        <span>{login.backToSite}</span>
      </Link>
    </div>
  );
}
