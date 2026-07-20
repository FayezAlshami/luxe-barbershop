"use client";

import Link from "next/link";
import {
  Bell,
  BellOff,
  CalendarCheck,
  BarChart3,
  Images,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Scissors,
  Settings,
  Star,
  Globe,
  X,
  ChevronRight,
} from "lucide-react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { clearAdminToken, getAdminRole } from "@/lib/admin/auth-storage";
import { useAdminAppointmentWs } from "@/lib/admin/use-admin-appointment-ws";
import type { AppointmentCreatedPayload } from "@/lib/admin/use-admin-appointment-ws";
import { fetchNewAppointmentsCount } from "@/lib/api/admin-appointments";
import { withBasePath } from "@/lib/api/site-settings";
import {
  playBookingChime,
  primeBookingChimeAudio,
} from "@/lib/admin/booking-chime";
import { AdminBookingToast } from "@/components/admin/AdminBookingToast";
import { AdminLanguageSwitcher } from "@/components/admin/AdminLanguageSwitcher";
import { RequireAdmin } from "@/components/admin/RequireAdmin";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import { useSiteLogo } from "@/lib/site-logo-client";
import type { SiteSettings } from "@/lib/api/site-settings";
import type { Dictionary } from "@/types";
import type { Locale } from "@/types";

const BASELINE_KEY = "luxe_appt_baseline";
const POLL_MS = 22_000;

type AdminShellProps = {
  children: React.ReactNode;
  shell: Dictionary["admin"]["shell"];
  appointments: Pick<Dictionary["admin"]["appointments"], "newIncoming">;
  locale: Locale;
  siteSettings?: SiteSettings | null;
  dismissLabel: string;
};

function formatNotifBody(
  template: string,
  p: AppointmentCreatedPayload,
): string {
  return template
    .replace(/\{service\}/g, p.service_id)
    .replace(/\{date\}/g, p.booking_date)
    .replace(/\{time\}/g, p.time_slot)
    .replace(/\{code\}/g, p.confirmation_code);
}

/* ── Nav item type ───────────────────────────────────────── */
type NavItem = {
  key: string;
  href: string;
  label: string;
  icon: React.ElementType;
  badge: boolean;
};

/* ── Icon map ────────────────────────────────────────────── */
const NAV_ICONS: Record<string, React.ElementType> = {
  navDashboard: LayoutDashboard,
  navOurWork: Images,
  navAppointments: CalendarCheck,
  navServices: Scissors,
  navReviews: Star,
  navSettings: Settings,
  navStatistics: BarChart3,
};

/* ── Sidebar nav link ────────────────────────────────────── */
function SidebarLink({
  item,
  active,
  badge,
  count,
  badgeLabel,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  badge: boolean;
  count: number;
  badgeLabel: string;
  onClick?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onClick}
      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
        active
          ? "bg-gradient-to-r from-gold/15 to-gold/5 text-gold shadow-[inset_0_0_0_1px_rgba(198,167,106,0.22)]"
          : "text-light/50 hover:bg-white/[0.04] hover:text-light/80"
      }`}
    >
      {active && (
        <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-gold" />
      )}
      <Icon
        className={`h-4 w-4 shrink-0 transition-colors ${
          active ? "text-gold" : "text-light/35 group-hover:text-light/60"
        }`}
        strokeWidth={active ? 2.2 : 1.75}
      />
      <span className="flex-1 truncate">{item.label}</span>
      {badge && count > 0 && (
        <span
          className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold text-[10px] font-bold text-primary-dark px-1 tabular-nums"
          aria-label={badgeLabel}
        >
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}

/* ── Bottom tab (mobile) ─────────────────────────────────── */
function BottomTab({
  icon: Icon,
  label,
  active,
  badge,
  count,
  href,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  active: boolean;
  badge?: boolean;
  count?: number;
  href?: string;
  onClick?: () => void;
}) {
  const cls = `relative flex flex-1 flex-col items-center justify-center gap-1 py-2 transition-colors ${
    active ? "text-gold" : "text-light/35"
  }`;

  const content = (
    <>
      <span className="relative">
        <Icon
          className="h-5 w-5"
          strokeWidth={active ? 2.2 : 1.75}
        />
        {badge && count && count > 0 ? (
          <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold text-[9px] font-bold text-primary-dark px-0.5 tabular-nums">
            {count > 9 ? "9+" : count}
          </span>
        ) : null}
      </span>
      <span className="text-[10px] font-semibold tracking-wide truncate max-w-[52px]">
        {label}
      </span>
      {active && (
        <span className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-t-full bg-gold" />
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cls}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick}>
      {content}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════
   Main Shell
═══════════════════════════════════════════════════════════ */
export function AdminShell({
  children,
  shell,
  appointments,
  locale,
  siteSettings,
  dismissLabel,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams();
  const resolvedLocale =
    typeof params?.locale === "string" ? params.locale : locale;
  const rtl = ADMIN_LAYOUT_RTL;
  const logoSrc = useSiteLogo(siteSettings);
  const adminBase = `/${resolvedLocale}/admin`;
  const dash = `${adminBase}/dashboard`;
  const fallbackNotifIcon = withBasePath("/photo/logo.png");

  const [role, setRole] = useState<"admin" | "staff" | null>(null);
  const [newApptCount, setNewApptCount] = useState(0);
  const [bookingToast, setBookingToast] =
    useState<AppointmentCreatedPayload | null>(null);
  const [notifPerm, setNotifPerm] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const [moreOpen, setMoreOpen] = useState(false);
  const moreSheetRef = useRef<HTMLDivElement>(null);

  /* ── Role ── */
  useEffect(() => {
    const id = window.setTimeout(() => setRole(getAdminRole()), 0);
    return () => window.clearTimeout(id);
  }, []);

  /* ── Notifications permission ── */
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (typeof Notification === "undefined") {
        setNotifPerm("unsupported");
        return;
      }
      setNotifPerm(Notification.permission);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (notifPerm === "granted") void primeBookingChimeAudio();
  }, [notifPerm]);

  useAdminAppointmentWs(role !== null);

  /* close more-sheet on route change */
  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  /* close more-sheet on outside click */
  useEffect(() => {
    if (!moreOpen) return;
    function handleClick(e: MouseEvent) {
      if (
        moreSheetRef.current &&
        !moreSheetRef.current.contains(e.target as Node)
      ) {
        setMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [moreOpen]);

  /* ── Appointment polling ── */
  const ensureBaseline = useCallback(() => {
    try {
      if (!sessionStorage.getItem(BASELINE_KEY)) {
        sessionStorage.setItem(BASELINE_KEY, new Date().toISOString());
      }
    } catch { /* ignore */ }
  }, []);

  const pollNew = useCallback(async () => {
    ensureBaseline();
    let since: string;
    try {
      since = sessionStorage.getItem(BASELINE_KEY) ?? new Date().toISOString();
    } catch {
      since = new Date().toISOString();
    }
    const n = await fetchNewAppointmentsCount(since);
    if (typeof n === "number" && n > 0) setNewApptCount(n);
    else setNewApptCount(0);
  }, [ensureBaseline]);

  useEffect(() => {
    ensureBaseline();
    const t0 = window.setTimeout(() => void pollNew(), 0);
    const t = window.setInterval(pollNew, POLL_MS);
    const onFocus = () => pollNew();
    const onReset = () => pollNew();
    window.addEventListener("focus", onFocus);
    window.addEventListener("luxe-appt-baseline-reset", onReset);
    return () => {
      window.clearTimeout(t0);
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("luxe-appt-baseline-reset", onReset);
    };
  }, [ensureBaseline, pollNew]);

  useEffect(() => {
    if (!bookingToast) return;
    const t = window.setTimeout(() => setBookingToast(null), 12_000);
    return () => window.clearTimeout(t);
  }, [bookingToast]);

  useEffect(() => {
    function onCreated(ev: Event) {
      const e = ev as CustomEvent<AppointmentCreatedPayload>;
      const d = e.detail;
      if (!d) return;
      void pollNew();
      if (
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        void playBookingChime().catch(() => {});
        setBookingToast(d);
        const iconUrl = logoSrc || fallbackNotifIcon;
        try {
          new Notification(shell.notifNewTitle, {
            body: formatNotifBody(shell.notifNewBody, d),
            tag: `luxe-appt-${d.id}`,
            icon: iconUrl,
            badge: iconUrl,
            silent: false,
          } as NotificationOptions);
        } catch {
          try {
            new Notification(shell.notifNewTitle, {
              body: formatNotifBody(shell.notifNewBody, d),
              tag: `luxe-appt-${d.id}`,
              icon: iconUrl,
            });
          } catch { /* ignore */ }
        }
      }
    }
    window.addEventListener("luxe-appointment-created", onCreated);
    return () =>
      window.removeEventListener("luxe-appointment-created", onCreated);
  }, [logoSrc, fallbackNotifIcon, pollNew, shell.notifNewBody, shell.notifNewTitle]);

  async function requestDesktopNotifications() {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setNotifPerm(p);
    if (p === "granted") void primeBookingChimeAudio();
  }

  function logout() {
    clearAdminToken();
    try { sessionStorage.removeItem(BASELINE_KEY); } catch { /* ignore */ }
    router.replace(`/${resolvedLocale}/admin`);
    router.refresh();
  }

  /* ── Nav arrays ── */
  const navAdmin: NavItem[] = [
    { key: "navDashboard", href: dash, label: shell.navDashboard, icon: NAV_ICONS.navDashboard, badge: false },
    { key: "navAppointments", href: `${dash}/appointments`, label: shell.navAppointments, icon: NAV_ICONS.navAppointments, badge: true },
    { key: "navServices", href: `${dash}/services`, label: shell.navServices, icon: NAV_ICONS.navServices, badge: false },
    { key: "navOurWork", href: `${dash}/gallery`, label: shell.navOurWork, icon: NAV_ICONS.navOurWork, badge: false },
    { key: "navReviews", href: `${dash}/reviews`, label: shell.navReviews, icon: NAV_ICONS.navReviews, badge: false },
    { key: "navStatistics", href: `${dash}/statistics`, label: shell.navStatistics, icon: NAV_ICONS.navStatistics, badge: false },
    { key: "navSettings", href: `${dash}/settings`, label: shell.navSettings, icon: NAV_ICONS.navSettings, badge: false },
  ];

  const navStaff: NavItem[] = [
    { key: "navDashboard", href: dash, label: shell.navDashboard, icon: NAV_ICONS.navDashboard, badge: false },
    { key: "navAppointments", href: `${dash}/appointments`, label: shell.navAppointments, icon: NAV_ICONS.navAppointments, badge: true },
  ];

  const nav = role === "staff" ? navStaff : navAdmin;

  /* Bottom tabs: first 4 main + "More" for admin */
  const BOTTOM_MAIN_COUNT = 4;
  const bottomMain = nav.slice(0, BOTTOM_MAIN_COUNT);
  const bottomMore = nav.slice(BOTTOM_MAIN_COUNT);
  const moreActive = bottomMore.some((item) => pathname === item.href);

  const brand = role === "staff" ? shell.brandStaff : shell.brand;

  /* ═══════════════════════════════════════════════════════
     Render
  ═══════════════════════════════════════════════════════ */
  return (
    <RequireAdmin verifyingLabel={shell.verifying}>
      <div className="min-h-screen bg-[#080808] text-light">

        {/* ════════════════════════════════════════
            DESKTOP SIDEBAR (lg+)
        ════════════════════════════════════════ */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[240px] lg:flex-col bg-[#0c0c0c] border-r border-white/[0.055] shadow-[1px_0_0_rgba(198,167,106,0.04)]">

          {/* Brand */}
          <div className="flex items-center gap-3 px-5 py-[18px] border-b border-white/[0.055]">
            <div className="relative flex-shrink-0">
              <SiteLogoImage
                initialSettings={siteSettings}
                className="h-9 w-9 object-contain rounded-lg"
              />
              {newApptCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-gold text-[9px] font-bold text-primary-dark">
                  {newApptCount > 9 ? "9+" : newApptCount}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-sm font-bold text-light/90 tracking-wide truncate">
                {brand}
              </p>
              {role && (
                <span className="inline-flex items-center gap-1 mt-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
                  <span className="text-[10px] font-medium text-light/35 uppercase tracking-widest">
                    {role}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Admin navigation">
            <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-light/20">
              Navigation
            </p>
            {nav.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                active={pathname === item.href}
                badge={item.badge}
                count={newApptCount}
                badgeLabel={appointments.newIncoming}
              />
            ))}
          </nav>

          {/* Bottom section */}
          <div className="px-3 py-3 border-t border-white/[0.055] space-y-0.5">
            <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-light/20">
              Preferences
            </p>

            {/* Notifications */}
            {notifPerm !== "unsupported" && (
              notifPerm === "granted" ? (
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
                  <Bell className="h-4 w-4 text-emerald-400/70 shrink-0" strokeWidth={1.75} />
                  <span className="text-xs text-emerald-400/70 truncate">{shell.notificationsOn}</span>
                </div>
              ) : notifPerm === "denied" ? (
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
                  <BellOff className="h-4 w-4 text-light/20 shrink-0" strokeWidth={1.75} />
                  <span className="text-[11px] text-light/25 truncate">{shell.notificationsBlocked}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void requestDesktopNotifications()}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-light/40 hover:bg-white/[0.04] hover:text-light/70 transition-colors"
                >
                  <Bell className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span className="text-xs truncate">{shell.enableNotifications}</span>
                </button>
              )
            )}

            {/* Language */}
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
              <Globe className="h-4 w-4 text-light/25 shrink-0" strokeWidth={1.75} />
              <AdminLanguageSwitcher
                currentLocale={resolvedLocale as Locale}
                label={shell.language}
              />
            </div>

            {/* Logout */}
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-light/35 hover:bg-red-950/40 hover:text-red-400 transition-colors group"
            >
              <LogOut className="h-4 w-4 shrink-0 transition-colors" strokeWidth={1.75} />
              <span className="text-xs">{shell.logOut}</span>
            </button>
          </div>
        </aside>

        {/* ════════════════════════════════════════
            MAIN CONTENT AREA
        ════════════════════════════════════════ */}
        <div className="flex min-h-screen flex-col lg:pl-[240px]">

          {/* ── Topbar (mobile only — desktop needs no topbar) ── */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/[0.055] bg-[#080808]/96 backdrop-blur-md px-4 lg:hidden">
            {/* Logo + brand */}
            <div className="flex items-center gap-2.5 min-w-0">
              <SiteLogoImage
                initialSettings={siteSettings}
                className="h-7 w-7 shrink-0 object-contain rounded-md"
              />
              <span className="font-heading text-sm font-bold text-light/80 truncate tracking-wide">
                {brand}
              </span>
            </div>

            {/* Right: new booking pill + notification */}
            <div className="flex items-center gap-2 shrink-0">
              {newApptCount > 0 && (
                <Link
                  href={`${dash}/appointments`}
                  className="flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/10 px-2.5 py-1 text-[10px] font-bold text-gold"
                >
                  <CalendarCheck className="h-3 w-3" />
                  {newApptCount}
                </Link>
              )}
              {notifPerm !== "granted" && notifPerm !== "unsupported" && notifPerm !== "denied" && (
                <button
                  type="button"
                  onClick={() => void requestDesktopNotifications()}
                  className="rounded-lg p-1.5 text-light/30 hover:text-light/60 transition-colors"
                >
                  <Bell className="h-4.5 w-4.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </header>

          {/* ── Page content ── */}
          <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10
                           pb-[calc(1.5rem+72px)] lg:pb-10
                           max-w-5xl w-full mx-auto">
            {children}
          </main>
        </div>

        {/* ════════════════════════════════════════
            MOBILE BOTTOM TAB BAR (< lg)
        ════════════════════════════════════════ */}
        <nav
          className="fixed bottom-0 inset-x-0 z-40 flex lg:hidden
                     border-t border-white/[0.07]
                     bg-[#0c0c0c]/97 backdrop-blur-xl
                     shadow-[0_-1px_0_rgba(198,167,106,0.06)]"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          aria-label="Mobile navigation"
        >
          {bottomMain.map((item) => (
            <BottomTab
              key={item.href}
              icon={item.icon}
              label={item.label}
              active={pathname === item.href}
              badge={item.badge}
              count={newApptCount}
              href={item.href}
            />
          ))}

          {/* More button (admin only) */}
          {bottomMore.length > 0 && (
            <BottomTab
              icon={MoreHorizontal}
              label="More"
              active={moreActive || moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
            />
          )}
        </nav>

        {/* ════════════════════════════════════════
            MOBILE "MORE" SHEET
        ════════════════════════════════════════ */}
        {moreOpen && (
          <>
            {/* Overlay */}
            <div
              className="fixed inset-0 z-[45] bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={() => setMoreOpen(false)}
              aria-hidden
            />
            {/* Sheet */}
            <div
              ref={moreSheetRef}
              className="fixed bottom-0 inset-x-0 z-50 lg:hidden rounded-t-2xl border-t border-white/[0.08] bg-[#111] shadow-[0_-8px_40px_rgba(0,0,0,0.6)]"
              style={{ paddingBottom: "env(safe-area-inset-bottom, 12px)" }}
            >
              {/* Handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="h-1 w-10 rounded-full bg-white/10" />
              </div>

              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-light/30">
                  More
                </p>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="rounded-lg p-1.5 text-light/30 hover:text-light/60"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* More nav items */}
              <div className="px-4 py-3 space-y-0.5">
                {bottomMore.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3.5 rounded-xl px-4 py-3.5 transition-colors ${
                        active
                          ? "bg-gold/12 text-gold"
                          : "text-light/60 hover:bg-white/[0.04] hover:text-light/80"
                      }`}
                    >
                      <Icon className={`h-5 w-5 shrink-0 ${active ? "text-gold" : "text-light/40"}`} strokeWidth={1.75} />
                      <span className="flex-1 text-sm font-medium">{item.label}</span>
                      <ChevronRight className="h-4 w-4 text-light/20" />
                    </Link>
                  );
                })}
              </div>

              {/* Bottom actions in sheet */}
              <div className="px-4 py-3 border-t border-white/[0.06] space-y-2">
                {/* Language */}
                <div className="flex items-center gap-3.5 px-4 py-3 rounded-xl">
                  <Globe className="h-5 w-5 shrink-0 text-light/35" strokeWidth={1.75} />
                  <AdminLanguageSwitcher
                    currentLocale={resolvedLocale as Locale}
                    label={shell.language}
                  />
                </div>

                {/* Notifications */}
                {notifPerm !== "unsupported" && notifPerm !== "granted" && notifPerm !== "denied" && (
                  <button
                    type="button"
                    onClick={() => void requestDesktopNotifications()}
                    className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-light/50 hover:bg-white/[0.04]"
                  >
                    <Bell className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                    <span className="text-sm font-medium">{shell.enableNotifications}</span>
                  </button>
                )}
                {notifPerm === "granted" && (
                  <div className="flex items-center gap-3.5 px-4 py-3 rounded-xl">
                    <Bell className="h-5 w-5 shrink-0 text-emerald-400/70" strokeWidth={1.75} />
                    <span className="text-sm text-emerald-400/70">{shell.notificationsOn}</span>
                  </div>
                )}

                {/* Logout */}
                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-red-400/70 hover:bg-red-950/30 hover:text-red-400 transition-colors"
                >
                  <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                  <span className="text-sm font-medium">{shell.logOut}</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── Booking toast ── */}
        <AdminBookingToast
          payload={bookingToast}
          appointmentsHref={`${dash}/appointments`}
          title={shell.notifNewTitle}
          body={
            bookingToast
              ? formatNotifBody(shell.notifNewBody, bookingToast)
              : ""
          }
          viewAppointmentsLabel={shell.navAppointments}
          dismissLabel={dismissLabel}
          rtl={rtl}
          onDismiss={() => setBookingToast(null)}
        />
      </div>
    </RequireAdmin>
  );
}
