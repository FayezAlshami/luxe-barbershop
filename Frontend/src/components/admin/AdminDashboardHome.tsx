"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Images,
  Scissors,
  Settings,
  Star,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronRight,
} from "lucide-react";
import { LottieLoader } from "@/components/admin/LottieLoader";
import { getAdminRole } from "@/lib/admin/auth-storage";
import {
  fetchAdminAppointments,
  type AdminAppointmentRow,
} from "@/lib/api/admin-appointments";
import { fetchAdminAnalytics } from "@/lib/api/admin-analytics";
import type { Dictionary } from "@/types";
import type { Locale } from "@/types";

/* ── helpers ─────────────────────────────────────────────── */
function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function weekStartIso(): string {
  const d = new Date();
  const day = d.getDay() === 0 ? 6 : d.getDay() - 1; // Monday = 0
  d.setDate(d.getDate() - day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function fmtTime(iso: string): string {
  // "HH:MM" or "HH:MM:SS" → "HH:MM"
  return iso.slice(0, 5);
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });
}

/* ── types ───────────────────────────────────────────────── */
type AdminDashboardHomeProps = {
  dashboard: Dictionary["admin"]["dashboard"];
  shell: Pick<
    Dictionary["admin"]["shell"],
    | "navOurWork"
    | "navAppointments"
    | "navServices"
    | "navStatistics"
    | "navReviews"
    | "navSettings"
  >;
  locale: Locale;
};

type Stats = {
  todayTotal: number;
  todayConfirmed: number;
  todayCancelled: number;
  weekRevenue: number;
  currency: string;
  topService: string | null;
};

/* ── Stat card ───────────────────────────────────────────── */
function StatCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  sub?: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 ${color}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-light/35 mb-2">
            {label}
          </p>
          <p className="font-heading text-3xl font-bold text-light/95 tabular-nums">
            {value}
          </p>
          {sub && (
            <p className="mt-1 text-[11px] text-light/35 truncate">{sub}</p>
          )}
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.05]">
          <Icon className="h-5 w-5 text-light/50" strokeWidth={1.75} />
        </div>
      </div>
    </div>
  );
}

/* ── Status pill ─────────────────────────────────────────── */
function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase();
  if (s === "confirmed")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
        <CheckCircle2 className="h-2.5 w-2.5" /> Confirmed
      </span>
    );
  if (s === "cancelled")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-semibold text-red-400">
        <XCircle className="h-2.5 w-2.5" /> Cancelled
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
      <Clock className="h-2.5 w-2.5" /> {status}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════
   Main component
═══════════════════════════════════════════════════════════ */
export function AdminDashboardHome({
  dashboard,
  shell,
  locale,
}: AdminDashboardHomeProps) {
  const params = useParams();
  const resolved =
    typeof params?.locale === "string" ? params.locale : locale;
  const base = `/${resolved}/admin/dashboard`;

  const [role, setRole] = useState<"admin" | "staff" | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentAppts, setRecentAppts] = useState<AdminAppointmentRow[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  /* Role */
  useEffect(() => {
    const id = window.setTimeout(() => setRole(getAdminRole()), 0);
    return () => window.clearTimeout(id);
  }, []);

  /* Fetch stats */
  useEffect(() => {
    async function load() {
      setLoadingStats(true);
      const today = todayIso();
      const weekStart = weekStartIso();

      const [todayRes, weekRes] = await Promise.all([
        fetchAdminAppointments({ booking_date: today, limit: 50 }),
        fetchAdminAnalytics(weekStart, today),
      ]);

      const todayPage = todayRes.ok ? todayRes.page : null;
      const weekData = weekRes.ok ? weekRes.data : null;

      setStats({
        todayTotal: todayPage?.total ?? 0,
        todayConfirmed: todayPage?.confirmed_count ?? 0,
        todayCancelled: todayPage?.cancelled_count ?? 0,
        weekRevenue: weekData?.total_revenue ?? 0,
        currency: weekData?.currency ?? "€",
        topService: weekData?.top_service?.label ?? null,
      });

      if (todayPage?.items) {
        setRecentAppts(todayPage.items.slice(0, 6));
      }
      setLoadingStats(false);
    }
    void load();
  }, []);

  /* ── Quick nav cards ── */
  type NavCard = {
    href: string;
    title: string;
    desc: string;
    icon: React.ElementType;
    border: string;
    glow: string;
  };

  const adminCards: NavCard[] = [
    {
      href: `${base}/appointments`,
      title: shell.navAppointments,
      desc: dashboard.cardAppointmentsDesc,
      icon: CalendarCheck,
      border: "border-emerald-500/15 hover:border-emerald-500/30",
      glow: "group-hover:bg-emerald-500/5",
    },
    {
      href: `${base}/services`,
      title: shell.navServices,
      desc: dashboard.cardServicesDesc,
      icon: Scissors,
      border: "border-gold/15 hover:border-gold/30",
      glow: "group-hover:bg-gold/5",
    },
    {
      href: `${base}/gallery`,
      title: shell.navOurWork,
      desc: dashboard.cardGalleryDesc,
      icon: Images,
      border: "border-blue-500/15 hover:border-blue-500/30",
      glow: "group-hover:bg-blue-500/5",
    },
    {
      href: `${base}/statistics`,
      title: shell.navStatistics,
      desc: dashboard.cardStatisticsDesc,
      icon: BarChart3,
      border: "border-violet-500/15 hover:border-violet-500/30",
      glow: "group-hover:bg-violet-500/5",
    },
    {
      href: `${base}/reviews`,
      title: shell.navReviews,
      desc: dashboard.cardReviewsDesc,
      icon: Star,
      border: "border-amber-500/15 hover:border-amber-500/30",
      glow: "group-hover:bg-amber-500/5",
    },
    {
      href: `${base}/settings`,
      title: shell.navSettings,
      desc: dashboard.cardSettingsDesc,
      icon: Settings,
      border: "border-slate-500/15 hover:border-slate-500/30",
      glow: "group-hover:bg-slate-500/5",
    },
  ] as NavCard[];

  const staffCards: NavCard[] = [
    {
      href: `${base}/appointments`,
      title: shell.navAppointments,
      desc: dashboard.homeWelcomeStaff,
      icon: CalendarCheck,
      border: "border-emerald-500/15 hover:border-emerald-500/30",
      glow: "group-hover:bg-emerald-500/5",
    },
  ];

  /* ── Loading state ── */
  if (role === null) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LottieLoader size="lg" label="Loading dashboard…" />
      </div>
    );
  }

  const cards = role === "staff" ? staffCards : adminCards;
  const todayLabel = new Date().toLocaleDateString("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-8">

      {/* ── Header greeting ── */}
      <div>
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold/60 mb-1">
              {greeting()} ·{" "}
              <span className="text-light/30 normal-case tracking-normal font-normal">
                {todayLabel}
              </span>
            </p>
            <h1 className="font-heading text-2xl font-bold text-light md:text-3xl">
              {dashboard.title}
            </h1>
          </div>
          <Link
            href={`${base}/appointments`}
            className="flex items-center gap-2 rounded-xl border border-gold/20 bg-gold/8 px-4 py-2 text-xs font-semibold text-gold/90 hover:bg-gold/14 transition-colors shrink-0"
          >
            <CalendarCheck className="h-3.5 w-3.5" />
            {shell.navAppointments}
            <ChevronRight className="h-3.5 w-3.5 text-gold/50" />
          </Link>
        </div>
        <div className="mt-5 h-px bg-gradient-to-r from-gold/15 via-white/[0.03] to-transparent" />
      </div>

      {/* ── Stats row (admin only) ── */}
      {role === "admin" && (
        <div>
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-light/25">
            Today&apos;s Overview
          </p>
          {loadingStats ? (
            <div className="flex h-28 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02]">
              <LottieLoader size="sm" label="Fetching stats…" />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Bookings Today"
                value={stats?.todayTotal ?? 0}
                icon={CalendarCheck}
                color="border-white/[0.07] bg-white/[0.02]"
                sub={`${stats?.todayConfirmed ?? 0} confirmed`}
              />
              <StatCard
                label="Confirmed"
                value={stats?.todayConfirmed ?? 0}
                icon={CheckCircle2}
                color="border-emerald-500/12 bg-emerald-500/[0.03]"
              />
              <StatCard
                label="Week Revenue"
                value={`${stats?.currency ?? "€"}${(stats?.weekRevenue ?? 0).toFixed(0)}`}
                icon={TrendingUp}
                color="border-gold/12 bg-gold/[0.03]"
              />
              <StatCard
                label="Top Service"
                value={stats?.topService ?? "—"}
                icon={Star}
                color="border-violet-500/12 bg-violet-500/[0.03]"
              />
            </div>
          )}
        </div>
      )}

      {/* ── Today's appointments mini-list (admin) ── */}
      {role === "admin" && !loadingStats && recentAppts.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-light/25">
              Today&apos;s Appointments
            </p>
            <Link
              href={`${base}/appointments`}
              className="text-[10px] font-semibold text-gold/60 hover:text-gold transition-colors tracking-wide"
            >
              View all →
            </Link>
          </div>

          <div className="rounded-2xl border border-white/[0.07] overflow-hidden">
            {recentAppts.map((appt, i) => (
              <div
                key={appt.id}
                className={`flex items-center gap-3 px-4 py-3.5 ${
                  i < recentAppts.length - 1
                    ? "border-b border-white/[0.05]"
                    : ""
                }`}
              >
                {/* Time */}
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] border border-white/[0.06]">
                  <Clock className="h-3.5 w-3.5 text-light/40" strokeWidth={1.75} />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-light/80 truncate">
                    {appt.service_id ?? "—"}
                  </p>
                  <p className="text-[11px] text-light/35 tabular-nums">
                    {fmtTime(appt.time_slot)} · {fmtDate(appt.booking_date)}
                  </p>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-1.5">
                  <StatusPill status={appt.status} />
                  <p className="text-[10px] font-mono text-light/25 tracking-wide">
                    {appt.confirmation_code}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Quick navigation cards ── */}
      <div>
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-light/25">
          Quick Access
        </p>
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <li key={card.href}>
                <Link
                  href={card.href}
                  className={`group relative flex items-center gap-4 overflow-hidden rounded-xl border bg-white/[0.02] p-4 transition-all duration-250 ${card.border}`}
                >
                  <div
                    className={`absolute inset-0 transition-colors duration-250 ${card.glow}`}
                  />
                  <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] border border-white/[0.07]">
                    <Icon
                      className="h-4.5 w-4.5 text-light/50 group-hover:text-light/80 transition-colors"
                      strokeWidth={1.75}
                    />
                  </div>
                  <div className="relative flex-1 min-w-0">
                    <p className="text-sm font-semibold text-light/80 group-hover:text-light transition-colors truncate">
                      {card.title}
                    </p>
                    <p className="text-[11px] text-light/35 truncate">
                      {card.desc}
                    </p>
                  </div>
                  <ArrowRight className="relative h-4 w-4 shrink-0 text-light/15 transition-all group-hover:translate-x-0.5 group-hover:text-light/40" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );

}
