"use client";

import { BarChart3, Download, LineChart } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { exportStatisticsPdf } from "@/lib/admin/statistics-pdf";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import {
  fetchAdminAnalytics,
  type AnalyticsPayload,
} from "@/lib/api/admin-analytics";
import type { Dictionary } from "@/types";

function isoRangeDaysBack(days: number): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - (days - 1));
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function formatMoney(amount: number, currency: string): string {
  const n = Number.isFinite(amount) ? amount : 0;
  const c = currency.trim();
  if (c === "€" || c === "\u20ac") {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 2,
      }).format(n);
    } catch {
      return `€${n.toFixed(2)}`;
    }
  }
  if (c === "$") {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      }).format(n);
    } catch {
      return `$${n.toFixed(2)}`;
    }
  }
  if (c.length === 3 && /^[A-Z]{3}$/i.test(c)) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: c.toUpperCase(),
        maximumFractionDigits: 2,
      }).format(n);
    } catch {
      return `${c}${n.toFixed(2)}`;
    }
  }
  return `${c}${n.toFixed(2)}`;
}

function SummaryCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: "gold" | "emerald" | "rose" | "slate";
}) {
  const border =
    accent === "gold"
      ? "border-gold/25 bg-gradient-to-br from-gold/[0.08] to-transparent"
      : accent === "emerald"
        ? "border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.07] to-transparent"
        : accent === "rose"
          ? "border-rose-500/25 bg-gradient-to-br from-rose-500/[0.07] to-transparent"
          : "border-white/12 bg-gradient-to-br from-white/[0.05] to-transparent";
  const text =
    accent === "gold"
      ? "text-gold"
      : accent === "emerald"
        ? "text-emerald-400/95"
        : accent === "rose"
          ? "text-rose-300/90"
          : "text-light/88";

  return (
    <div
      className={`rounded-2xl border px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] ${border}`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-light/38">
        {label}
      </p>
      <p
        className={`mt-2 font-heading text-2xl font-bold tabular-nums md:text-3xl ${text}`}
      >
        {value}
      </p>
    </div>
  );
}

type StatisticsPanelProps = {
  copy: Dictionary["admin"]["statistics"];
};

export function StatisticsPanel({ copy }: StatisticsPanelProps) {
  const rtl = ADMIN_LAYOUT_RTL;
  const chartRef = useRef<HTMLDivElement>(null);
  const initial = useMemo(() => isoRangeDaysBack(30), []);
  const [draftFrom, setDraftFrom] = useState(initial.from);
  const [draftTo, setDraftTo] = useState(initial.to);
  const [appliedFrom, setAppliedFrom] = useState(initial.from);
  const [appliedTo, setAppliedTo] = useState(initial.to);
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchAdminAnalytics(appliedFrom, appliedTo);
    if (!res.ok) {
      setError(
        res.status === 403
          ? `${copy.loadFailed} (403)`
          : `${copy.loadFailed}${res.detail ? ` — ${res.detail}` : ""}`,
      );
      setData(null);
    } else {
      setData(res.data);
    }
    setLoading(false);
  }, [appliedFrom, appliedTo, copy.loadFailed]);

  useEffect(() => {
    void load();
  }, [load]);

  function applyPreset(days: number) {
    const r = isoRangeDaysBack(days);
    setDraftFrom(r.from);
    setDraftTo(r.to);
    setAppliedFrom(r.from);
    setAppliedTo(r.to);
  }

  function applyRange() {
    if (!draftFrom || !draftTo) return;
    if (draftFrom > draftTo) return;
    setAppliedFrom(draftFrom);
    setAppliedTo(draftTo);
  }

  const chartPoints = useMemo(() => {
    if (!data?.series.length) return [];
    return data.series.map((row) => ({
      ...row,
      label: row.date.slice(5),
    }));
  }, [data]);

  async function onExportPdf() {
    if (!data || pdfBusy) return;
    setPdfBusy(true);
    try {
      const kpiRows: [string, string][] = [
        [
          copy.totalRevenue,
          formatMoney(data.total_revenue, data.currency),
        ],
        [copy.totalBookings, String(data.total_bookings)],
        [copy.confirmed, String(data.confirmed_count)],
        [copy.cancelled, String(data.cancelled_count)],
        [copy.avgPerDay, data.avg_bookings_per_day.toFixed(2)],
        [
          copy.topService,
          data.top_service
            ? `${data.top_service.label} (${data.top_service.bookings_count})`
            : copy.topServiceNone,
        ],
      ];
      await exportStatisticsPdf({
        analytics: data,
        chartElement: chartRef.current,
        reportTitle: copy.title,
        periodLine: `${data.date_from} → ${data.date_to}`,
        kpiHead: [copy.pdfMetric, copy.pdfValue],
        kpiRows,
        dailyTitle: copy.pdfDailyTitle,
        dailyHead: [
          copy.pdfColDate,
          copy.pdfColBookings,
          copy.pdfColRevenue,
        ],
        servicesTitle: copy.pdfServicesTitle,
        servicesHead: [copy.pdfColService, copy.pdfColCount],
        chartTitle: copy.pdfChartTitle,
        filename: copy.reportFilename,
      });
    } catch {
      setError(copy.exportFailed);
    } finally {
      setPdfBusy(false);
    }
  }

  const tooltipStyle = {
    backgroundColor: "#141414",
    border: "1px solid rgba(198,167,106,0.35)",
    borderRadius: 8,
    fontSize: 11,
  };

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

      <section className="mt-10 overflow-hidden rounded-2xl border border-gold/18 bg-gradient-to-br from-[#111]/90 via-[#0c0c0c] to-[#080808] shadow-[0_24px_48px_rgba(0,0,0,0.35)]">
        <div className="border-b border-gold/12 bg-white/[0.02] px-5 py-6 sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-1 flex-col gap-5">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg border border-gold/20 bg-gold/5 p-2 text-gold/80">
                  <BarChart3 className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-gold/75">
                    {copy.dateFrom} / {copy.dateTo}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-light/42">
                    {copy.applyRange}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => applyPreset(7)}
                      className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-light/65 transition hover:border-gold/35 hover:text-gold"
                    >
                      {copy.preset7d}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(30)}
                      className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-light/65 transition hover:border-gold/35 hover:text-gold"
                    >
                      {copy.preset30d}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(90)}
                      className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-light/65 transition hover:border-gold/35 hover:text-gold"
                    >
                      {copy.preset90d}
                    </button>
                  </div>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:max-w-xl">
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
                  </div>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => applyRange()}
                      disabled={
                        !draftFrom ||
                        !draftTo ||
                        draftFrom > draftTo ||
                        loading
                      }
                      className="min-h-[44px] rounded-xl border border-gold/45 bg-gold/[0.14] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-gold transition hover:bg-gold/[0.2] disabled:opacity-40"
                    >
                      {copy.applyRange}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={!data || loading || pdfBusy}
              onClick={() => void onExportPdf()}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-light/85 transition hover:border-gold/35 hover:text-gold disabled:opacity-40"
            >
              <Download className="h-4 w-4" strokeWidth={2} />
              {pdfBusy ? copy.exportingPdf : copy.exportPdf}
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <p className="mt-14 text-center text-sm text-light/45">{copy.loading}</p>
      ) : error ? (
        <p className="mt-14 text-center text-sm text-red-400/90">{error}</p>
      ) : data ? (
        <>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SummaryCard
              label={copy.totalRevenue}
              value={formatMoney(data.total_revenue, data.currency)}
              accent="gold"
            />
            <SummaryCard
              label={copy.totalBookings}
              value={String(data.total_bookings)}
              accent="slate"
            />
            <SummaryCard
              label={copy.confirmed}
              value={String(data.confirmed_count)}
              accent="emerald"
            />
            <SummaryCard
              label={copy.cancelled}
              value={String(data.cancelled_count)}
              accent="rose"
            />
            <SummaryCard
              label={copy.avgPerDay}
              value={data.avg_bookings_per_day.toFixed(2)}
              accent="slate"
            />
            <SummaryCard
              label={copy.topService}
              value={
                data.top_service
                  ? `${data.top_service.label} · ${data.top_service.bookings_count}`
                  : copy.topServiceNone
              }
              accent="gold"
            />
          </div>

          <div
            ref={chartRef}
            className="mt-10 space-y-10 rounded-2xl border border-gold/12 bg-gradient-to-b from-white/[0.03] to-transparent p-5 sm:p-8"
          >
            <div>
              <div className="mb-5 flex items-center gap-2">
                <LineChart className="h-4 w-4 text-gold/70" />
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold/75">
                  {copy.chartPerformance}
                </h3>
              </div>
              <div className="h-[280px] w-full min-h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartPoints}>
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 10 }}
                      axisLine={{ stroke: "rgba(198,167,106,0.2)" }}
                      interval="preserveStartEnd"
                      minTickGap={24}
                    />
                    <YAxis
                      yAxisId="b"
                      tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      width={36}
                    />
                    <YAxis
                      yAxisId="r"
                      orientation="right"
                      tick={{ fill: "rgba(198,167,106,0.65)", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      width={44}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ color: "rgba(255,255,255,0.85)" }}
                      formatter={(v, name) => {
                        const num = typeof v === "number" ? v : Number(v);
                        const n = Number.isFinite(num) ? num : 0;
                        if (name === "revenue")
                          return [
                            formatMoney(n, data.currency),
                            copy.revenueAxis,
                          ];
                        return [n, copy.bookingsAxis];
                      }}
                    />
                    <Bar
                      yAxisId="b"
                      dataKey="bookings_count"
                      name="bookings_count"
                      fill="rgba(198,167,106,0.28)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={28}
                    />
                    <Line
                      yAxisId="r"
                      type="monotone"
                      dataKey="revenue"
                      name="revenue"
                      stroke="#c6a76a"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {data.services.length > 0 ? (
              <div>
                <div className="mb-5 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-gold/70" />
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold/75">
                    {copy.chartServices}
                  </h3>
                </div>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.services.map((s) => ({
                        name:
                          s.label.length > 18
                            ? `${s.label.slice(0, 16)}…`
                            : s.label,
                        count: s.bookings_count,
                      }))}
                      layout="vertical"
                      margin={{ left: 8, right: 16 }}
                    >
                      <CartesianGrid
                        stroke="rgba(255,255,255,0.06)"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 10 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={100}
                        tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(v) => {
                          const num = typeof v === "number" ? v : Number(v);
                          const n = Number.isFinite(num) ? num : 0;
                          return [n, copy.bookingsAxis];
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill="rgba(198,167,106,0.45)"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
