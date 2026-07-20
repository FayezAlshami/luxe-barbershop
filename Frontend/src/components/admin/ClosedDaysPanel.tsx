"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarOff, Trash2 } from "lucide-react";
import { useParams } from "next/navigation";

import { AdminDatePicker } from "@/components/admin/AdminDatePicker";
import {
  addAdminClosedDay,
  deleteAdminClosedDay,
  fetchAdminClosedDays,
  type ClosedDayRow,
} from "@/lib/api/admin-closed-days";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import { defaultLocale, locales as appLocales, localeTags } from "@/lib/i18n/config";
import type { Dictionary, Locale } from "@/types";

type Copy = Dictionary["admin"]["closedDays"];

function formatClosedDate(iso: string, locale: Locale): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(localeTags[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function todayIsoLocal(): string {
  const t = new Date();
  const y = t.getFullYear();
  const mo = String(t.getMonth() + 1).padStart(2, "0");
  const da = String(t.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

export function ClosedDaysPanel({ copy }: { copy: Copy }) {
  const rtl = ADMIN_LAYOUT_RTL;
  const params = useParams();
  const raw =
    typeof params?.locale === "string" ? params.locale : defaultLocale;
  const locale = (
    appLocales.includes(raw as Locale) ? raw : defaultLocale
  ) as Locale;

  const [items, setItems] = useState<ClosedDayRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickDate, setPickDate] = useState("");
  const [label, setLabel] = useState("");
  const [adding, setAdding] = useState(false);
  const [removingDate, setRemovingDate] = useState<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchAdminClosedDays({ from: todayIsoLocal() });
    setLoading(false);
    if (!result.ok) {
      setMessage({ kind: "error", text: copy.loadFailed });
      return;
    }
    setItems(result.items);
  }, [copy.loadFailed]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAdd() {
    if (!pickDate) {
      setMessage({ kind: "error", text: copy.chooseDateFirst });
      return;
    }
    setAdding(true);
    setMessage(null);
    const result = await addAdminClosedDay({
      closed_date: pickDate,
      label: label.trim(),
    });
    setAdding(false);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.addFailed });
      return;
    }
    setPickDate("");
    setLabel("");
    setMessage({ kind: "success", text: copy.addSuccess });
    await load();
  }

  async function handleRemove(closedDate: string) {
    if (!window.confirm(copy.deleteConfirm)) return;
    setRemovingDate(closedDate);
    setMessage(null);
    const result = await deleteAdminClosedDay(closedDate);
    setRemovingDate(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.deleteFailed });
      return;
    }
    setMessage({ kind: "success", text: copy.deleteSuccess });
    await load();
  }

  return (
    <section
      dir={rtl ? "rtl" : "ltr"}
      className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8"
    >
      <div className="mb-6 flex items-start gap-3">
        <CalendarOff className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} />
        <div>
          <h2 className="font-heading text-xl font-bold text-light">{copy.title}</h2>
          <p className="mt-1 max-w-2xl text-sm text-light/55">{copy.subtitle}</p>
        </div>
      </div>

      <p className="mb-6 text-xs text-light/45">{copy.help}</p>

      <div className="mb-8 grid gap-4 md:grid-cols-[minmax(0,220px)_1fr_auto] md:items-end">
        <div>
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-gold/70">
            {copy.dateLabel}
          </label>
          <AdminDatePicker
            value={pickDate}
            onChange={setPickDate}
            placeholder={copy.datePlaceholder}
          />
        </div>
        <div>
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-gold/70">
            {copy.labelOptional}
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={128}
            placeholder={copy.labelPlaceholder}
            className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-light outline-none transition focus:border-gold/40"
          />
        </div>
        <button
          type="button"
          onClick={() => void handleAdd()}
          disabled={adding}
          className="rounded-lg border border-gold/40 bg-gold/10 px-5 py-2.5 text-sm font-semibold text-gold transition hover:bg-gold/20 disabled:opacity-50"
        >
          {adding ? copy.adding : copy.add}
        </button>
      </div>

      {message && (
        <p
          className={`mb-4 text-sm ${message.kind === "success" ? "text-emerald-400" : "text-red-400"}`}
        >
          {message.text}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-light/50">{copy.loading}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-light/50">{copy.empty}</p>
      ) : (
        <ul className="divide-y divide-white/8 rounded-xl border border-white/10">
          {items.map((row) => (
            <li
              key={row.closed_date}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-light">
                  {formatClosedDate(row.closed_date, locale)}
                </p>
                {row.label ? (
                  <p className="mt-0.5 text-xs text-light/45">{row.label}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => void handleRemove(row.closed_date)}
                disabled={removingDate === row.closed_date}
                className="inline-flex items-center gap-1.5 text-sm text-red-400/90 transition hover:text-red-300 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {removingDate === row.closed_date ? copy.deleting : copy.delete}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
