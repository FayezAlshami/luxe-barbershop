"use client";

import {
  CalendarClock,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Hash,
  RefreshCw,
  Scissors,
  Search,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  cancelAdminAppointment,
  fetchAdminAppointments,
  type AdminAppointmentRow,
} from "@/lib/api/admin-appointments";
import {
  fetchAdminServices,
  type AdminServiceRow,
} from "@/lib/api/admin-services";
import type { AppointmentCreatedPayload } from "@/lib/admin/use-admin-appointment-ws";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import { defaultLocale, locales as appLocales } from "@/lib/i18n/config";
import type { Dictionary, Locale } from "@/types";

const BASELINE_KEY = "luxe_appt_baseline";
const PAGE_SIZE = 25;

function tpl(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(vars[key] ?? ""),
  );
}

type AppointmentsPanelProps = {
  copy: Dictionary["admin"]["appointments"];
};

function serviceLabelForRow(
  row: AdminAppointmentRow,
  locale: Locale,
  byId: Map<string, AdminServiceRow>,
  removedLabel: string,
): string {
  if (row.services && row.services.length > 1) {
    const names = row.services.map((s) => {
      const n = s.name[locale] ?? s.name.en;
      return n?.trim() || s.id;
    });
    return names.join(locale === "ar" ? "، " : ", ");
  }
  const snap = row.service_name?.[locale] ?? row.service_name?.en;
  if (snap?.trim()) return snap.trim();
  if (row.service_id) {
    const svc = byId.get(row.service_id);
    const live = svc?.name[locale] ?? svc?.name.en;
    if (live?.trim()) return live.trim();
    return row.service_id;
  }
  return removedLabel;
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: "gold" | "emerald" | "rose";
}) {
  const border =
    accent === "gold"
      ? "border-gold/25 bg-gradient-to-br from-gold/[0.08] to-transparent"
      : accent === "emerald"
        ? "border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.07] to-transparent"
        : "border-rose-500/25 bg-gradient-to-br from-rose-500/[0.07] to-transparent";
  const text =
    accent === "gold"
      ? "text-gold"
      : accent === "emerald"
        ? "text-emerald-400/95"
        : "text-rose-300/90";

  return (
    <div
      className={`rounded-2xl border px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] ${border}`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-light/38">
        {label}
      </p>
      <p className={`mt-2 font-heading text-3xl font-bold tabular-nums ${text}`}>
        {value}
      </p>
    </div>
  );
}

function AppointmentCard({
  row,
  copy,
  busyId,
  onCancel,
  serviceLabel,
}: {
  row: AdminAppointmentRow;
  copy: Dictionary["admin"]["appointments"];
  busyId: string | null;
  onCancel: (id: string) => void;
  serviceLabel: string;
}) {
  const confirmed = row.status === "confirmed";
  return (
    <article className="rounded-2xl border border-white/[0.07] bg-gradient-to-b from-white/[0.045] to-transparent p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
            confirmed
              ? "bg-emerald-500/18 text-emerald-300/95 ring-1 ring-emerald-500/25"
              : "bg-white/[0.06] text-light/50 ring-1 ring-white/10"
          }`}
        >
          {confirmed ? copy.statusConfirmed : copy.statusCancelled}
        </span>
        <span className="font-mono text-xs font-medium text-gold/95">
          {row.confirmation_code}
        </span>
      </div>
      <div className="space-y-2.5 text-sm text-light/78">
        <div className="flex items-start gap-2.5">
          <Scissors className="mt-0.5 h-4 w-4 shrink-0 text-gold/45" />
          <span className="text-sm leading-relaxed text-light/88">
            {serviceLabel}
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-gold/45" />
          <span className="tabular-nums">
            {row.booking_date} · {row.time_slot}
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <Hash className="mt-0.5 h-4 w-4 shrink-0 text-gold/45" />
          <span className="text-light/48">{row.source}</span>
        </div>
      </div>
      <div className="mt-5 border-t border-white/[0.06] pt-4">
        {confirmed ? (
          <button
            type="button"
            disabled={busyId === row.id}
            onClick={() => void onCancel(row.id)}
            className="text-xs font-semibold text-rose-300/95 transition hover:text-rose-200 disabled:opacity-40"
          >
            {busyId === row.id ? "…" : copy.cancel}
          </button>
        ) : (
          <span className="text-xs text-light/32">{copy.cancelled}</span>
        )}
      </div>
    </article>
  );
}

export function AppointmentsPanel({ copy }: AppointmentsPanelProps) {
  const rtl = ADMIN_LAYOUT_RTL;
  const params = useParams();
  const raw =
    typeof params?.locale === "string" ? params.locale : defaultLocale;
  const locale = (
    appLocales.includes(raw as Locale) ? raw : defaultLocale
  ) as Locale;

  const [rows, setRows] = useState<AdminAppointmentRow[]>([]);
  const [services, setServices] = useState<AdminServiceRow[]>([]);
  const [total, setTotal] = useState(0);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [cancelledCount, setCancelledCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [draftFrom, setDraftFrom] = useState("");
  const [draftTo, setDraftTo] = useState("");
  const [draftCode, setDraftCode] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE) || 1);

  const servicesById = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services],
  );

  const labelForRow = useCallback(
    (row: AdminAppointmentRow) =>
      serviceLabelForRow(row, locale, servicesById, copy.serviceRemoved),
    [locale, servicesById, copy.serviceRemoved],
  );

  useEffect(() => {
    void fetchAdminServices().then((list) => {
      if (list) setServices(list);
    });
  }, []);

  const rangeLabel = useMemo(() => {
    if (total === 0) {
      return tpl(copy.rowsRange, { from: 0, to: 0, total: 0 });
    }
    const from = (page - 1) * PAGE_SIZE + 1;
    const to = Math.min(page * PAGE_SIZE, total);
    return tpl(copy.rowsRange, { from, to, total });
  }, [copy.rowsRange, page, total]);

  const resetBaseline = useCallback(() => {
    try {
      sessionStorage.setItem(BASELINE_KEY, new Date().toISOString());
      window.dispatchEvent(new Event("luxe-appt-baseline-reset"));
    } catch {
      /* ignore */
    }
  }, []);

  const load = useCallback(
    async (opts?: { soft?: boolean; pageOverride?: number }) => {
      const soft = opts?.soft === true;
      const p = opts?.pageOverride ?? page;
      if (!soft) {
        setError(null);
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const offset = (p - 1) * PAGE_SIZE;
      const params: Parameters<typeof fetchAdminAppointments>[0] = {
        limit: PAGE_SIZE,
        offset,
      };
      if (appliedFrom && appliedTo) {
        params.date_from = appliedFrom;
        params.date_to = appliedTo;
      }
      if (appliedCode.trim()) params.code = appliedCode.trim();
      const result = await fetchAdminAppointments(params);

      if (!result.ok) {
        const hint =
          result.status === 401
            ? `${copy.loadFailed} (401 — ${result.detail})`
            : `${copy.loadFailed} (${result.status || "?"}${result.detail ? ` — ${result.detail}` : ""})`;
        setError(hint);
        setRows([]);
        setTotal(0);
        setConfirmedCount(0);
        setCancelledCount(0);
      } else {
        const pg = result.page;
        setRows(pg.items);
        setTotal(pg.total);
        setConfirmedCount(pg.confirmed_count);
        setCancelledCount(pg.cancelled_count);
        if (!soft) setError(null);
      }
      setLoading(false);
      setRefreshing(false);
    },
    [copy.loadFailed, appliedFrom, appliedTo, appliedCode, page],
  );

  useEffect(() => {
    resetBaseline();
  }, [resetBaseline]);

  const listBootRef = useRef(false);
  useEffect(() => {
    const firstList = !listBootRef.current;
    listBootRef.current = true;
    void load({ soft: !firstList, pageOverride: page });
  }, [load, page]);

  useEffect(() => {
    const t = window.setInterval(() => void load({ soft: true }), 26_000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    function onCreated(ev: Event) {
      const e = ev as CustomEvent<AppointmentCreatedPayload>;
      if (e.detail) {
        setPage(1);
        void load({ soft: true, pageOverride: 1 });
      }
    }
    window.addEventListener("luxe-appointment-created", onCreated);
    return () =>
      window.removeEventListener("luxe-appointment-created", onCreated);
  }, [load]);

  useEffect(() => {
    if (page > totalPages && totalPages >= 1) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  async function onCancel(id: string) {
    if (!window.confirm(copy.confirmCancel)) return;
    setBusyId(id);
    const ok = await cancelAdminAppointment(id);
    setBusyId(null);
    if (ok) await load({ soft: true });
  }

  const dateRangeInvalid =
    (Boolean(draftFrom) !== Boolean(draftTo)) ||
    (Boolean(draftFrom && draftTo) && draftFrom > draftTo);

  function applyFilters() {
    if (dateRangeInvalid) return;
    setAppliedFrom(draftFrom);
    setAppliedTo(draftTo);
    setAppliedCode(draftCode);
    setPage(1);
  }

  function resetFilters() {
    setDraftFrom("");
    setDraftTo("");
    setDraftCode("");
    setAppliedFrom("");
    setAppliedTo("");
    setAppliedCode("");
    setPage(1);
  }

  return (
    <div className={rtl ? "text-end" : "text-start"}>
      <header className="relative border-s-4 border-gold/55 ps-6">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-light md:text-4xl">
          {copy.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-light/52">
          {copy.subtitle}
        </p>
      </header>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <StatCard label={copy.statTotal} value={total} accent="gold" />
        <StatCard
          label={copy.statConfirmed}
          value={confirmedCount}
          accent="emerald"
        />
        <StatCard
          label={copy.statCancelled}
          value={cancelledCount}
          accent="rose"
        />
      </div>

      <section className="mt-10 overflow-hidden rounded-2xl border border-gold/18 bg-gradient-to-br from-[#111]/90 via-[#0c0c0c] to-[#080808] shadow-[0_24px_48px_rgba(0,0,0,0.35)]">
        <div className="border-b border-gold/12 bg-white/[0.02] px-5 py-6 sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="mt-0.5 shrink-0 rounded-lg border border-gold/20 bg-gold/5 p-2 text-gold/80">
                <CalendarRange className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-gold/75">
                  {copy.filterSectionTitle}
                </h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-light/42">
                  {copy.filterSectionHint}
                </p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
                      {copy.dateFrom}
                    </span>
                    <AdminDatePicker
                      value={draftFrom}
                      onChange={setDraftFrom}
                      disabled={loading}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
                      {copy.dateTo}
                    </span>
                    <AdminDatePicker
                      value={draftTo}
                      onChange={setDraftTo}
                      disabled={loading}
                    />
                  </label>
                  <label className="block sm:col-span-2 lg:col-span-1">
                    <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-light/40">
                      <Search className="h-3 w-3 opacity-60" strokeWidth={2} />
                      {copy.searchByCode}
                    </span>
                    <input
                      type="search"
                      value={draftCode}
                      onChange={(e) => setDraftCode(e.target.value)}
                      placeholder={copy.searchPlaceholder}
                      autoComplete="off"
                      className="min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 font-mono text-sm text-light placeholder:text-light/25 shadow-inner outline-none transition focus:border-gold/40 focus:ring-1 focus:ring-gold/20"
                    />
                  </label>
                </div>
                {dateRangeInvalid ? (
                  <p className="mt-3 text-xs text-amber-400/90">
                    {copy.filterDateRangeHint}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={dateRangeInvalid || loading}
                    onClick={() => applyFilters()}
                    className="min-h-[44px] rounded-xl border border-gold/45 bg-gold/[0.14] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-gold transition hover:bg-gold/[0.2] disabled:opacity-40"
                  >
                    {copy.applyFilters}
                  </button>
                  <button
                    type="button"
                    onClick={() => resetFilters()}
                    className="min-h-[44px] rounded-xl border border-white/10 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-light/65 transition hover:border-gold/30 hover:text-gold"
                  >
                    {copy.resetFilters}
                  </button>
                  <span className="text-[10px] uppercase tracking-wider text-light/30">
                    {copy.allDates}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={refreshing || loading}
              onClick={() => void load({ soft: true })}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gold/[0.12] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-gold transition hover:bg-gold/[0.18] disabled:opacity-45"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              {copy.refresh}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-b border-white/[0.04] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-xs text-light/45">{rangeLabel}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-light/70 transition hover:border-gold/30 hover:text-gold disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
              {copy.prevPage}
            </button>
            <span className="px-2 text-xs font-medium tabular-nums text-light/55">
              {tpl(copy.pageOf, { current: page, pages: totalPages })}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-light/70 transition hover:border-gold/30 hover:text-gold disabled:opacity-35"
            >
              {copy.nextPage}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <p className="mt-14 text-center text-sm text-light/45">{copy.loading}</p>
      ) : error ? (
        <p className="mt-14 text-center text-sm text-red-400/90">{error}</p>
      ) : rows.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-8 py-16 text-center">
          <p className="text-sm text-light/45">{copy.empty}</p>
        </div>
      ) : (
        <>
          <div className="relative mt-10 space-y-4 md:hidden">
            {refreshing ? (
              <div
                className="pointer-events-none absolute inset-0 z-10 rounded-2xl bg-[#0a0a0a]/45 backdrop-blur-[1px]"
                aria-hidden
              />
            ) : null}
            {rows.map((r) => (
              <AppointmentCard
                key={r.id}
                row={r}
                copy={copy}
                busyId={busyId}
                onCancel={onCancel}
                serviceLabel={labelForRow(r)}
              />
            ))}
          </div>

          <div className="relative mt-10 hidden overflow-hidden rounded-2xl border border-gold/12 shadow-[inset_0_1px_0_rgba(198,167,106,0.06)] md:block">
            {refreshing ? (
              <div
                className="pointer-events-none absolute inset-0 z-10 bg-[#0a0a0a]/40 backdrop-blur-[1px]"
                aria-hidden
              />
            ) : null}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-start text-sm">
                <thead>
                  <tr className="bg-[#101010] text-[10px] font-bold uppercase tracking-[0.2em] text-light/38">
                    <th className="border-b border-gold/15 px-5 py-4 text-start font-semibold">
                      {copy.service}
                    </th>
                    <th className="border-b border-gold/15 px-5 py-4 text-start font-semibold">
                      {copy.date}
                    </th>
                    <th className="border-b border-gold/15 px-5 py-4 text-start font-semibold">
                      {copy.time}
                    </th>
                    <th className="border-b border-gold/15 px-5 py-4 text-start font-semibold">
                      {copy.code}
                    </th>
                    <th className="border-b border-gold/15 px-5 py-4 text-start font-semibold">
                      {copy.source}
                    </th>
                    <th className="border-b border-gold/15 px-5 py-4 text-start font-semibold">
                      {copy.status}
                    </th>
                    <th className="border-b border-gold/15 px-5 py-4 text-start font-semibold" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr
                      key={r.id}
                      className={`border-b border-white/[0.04] transition-colors hover:bg-white/[0.025] ${
                        i % 2 === 1 ? "bg-white/[0.012]" : ""
                      }`}
                    >
                      <td className="px-5 py-4 text-sm text-light/82">
                        {labelForRow(r)}
                      </td>
                      <td className="px-5 py-4 tabular-nums text-light/75">
                        {r.booking_date}
                      </td>
                      <td className="px-5 py-4 font-medium tabular-nums text-light/88">
                        {r.time_slot}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-gold/95">
                        {r.confirmation_code}
                      </td>
                      <td className="px-5 py-4 text-light/52">{r.source}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${
                            r.status === "confirmed"
                              ? "bg-emerald-500/16 text-emerald-300/95 ring-1 ring-emerald-500/22"
                              : "bg-white/[0.06] text-light/42 ring-1 ring-white/10"
                          }`}
                        >
                          {r.status === "cancelled"
                            ? copy.statusCancelled
                            : copy.statusConfirmed}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {r.status === "confirmed" ? (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => void onCancel(r.id)}
                            className="text-xs font-semibold text-rose-300/95 transition hover:text-rose-200 disabled:opacity-40"
                          >
                            {busyId === r.id ? "…" : copy.cancel}
                          </button>
                        ) : (
                          <span className="text-xs text-light/28">
                            {copy.cancelled}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
