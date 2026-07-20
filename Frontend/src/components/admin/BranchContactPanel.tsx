"use client";

import { useCallback, useEffect, useState } from "react";
import { branches } from "@/lib/data/branches";
import {
  contactRecordToForm,
  formToApiBody,
  type BranchContactForm,
  type ContactSlot,
} from "@/lib/branch-contact";
import {
  fetchAdminSiteSettings,
  SITE_SETTINGS_UPDATED_EVENT,
  updateAdminBranchContact,
  type SiteSettings,
} from "@/lib/api/site-settings";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import type { Dictionary } from "@/types";

type Copy = Dictionary["admin"]["branchContact"];

function hasStoredContact(settings: SiteSettings | null, branchId: string): boolean {
  const c = settings?.branch_contact?.[branchId];
  return Boolean(c?.phone_1 || c?.phone_2);
}

function slotOptions(
  form: BranchContactForm,
  copy: Copy,
): { value: string; label: string }[] {
  const opts: { value: string; label: string }[] = [
    { value: "", label: copy.slotNone },
  ];
  if (form.phone_1.trim()) {
    opts.push({
      value: "1",
      label: `${copy.slotPhone1} (${form.phone_1_type === "mobile" ? copy.typeMobile : copy.typeLandline})`,
    });
  }
  if (form.phone_2.trim()) {
    opts.push({
      value: "2",
      label: `${copy.slotPhone2} (${form.phone_2_type === "mobile" ? copy.typeMobile : copy.typeLandline})`,
    });
  }
  return opts;
}

export function BranchContactPanel({ copy }: { copy: Copy }) {
  const rtl = ADMIN_LAYOUT_RTL;
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [drafts, setDrafts] = useState<Record<string, BranchContactForm>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);

  const syncDrafts = useCallback((data: SiteSettings | null) => {
    if (!data) return;
    const next: Record<string, BranchContactForm> = {};
    for (const b of branches) {
      next[b.id] = contactRecordToForm(data.branch_contact?.[b.id], b);
    }
    setDrafts(next);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminSiteSettings();
    setSettings(data);
    syncDrafts(data);
    setLoading(false);
    if (!data) setMessage({ kind: "error", text: copy.loadFailed });
  }, [copy.loadFailed, syncDrafts]);

  useEffect(() => {
    void load();
  }, [load]);

  function publish(next: SiteSettings) {
    setSettings(next);
    syncDrafts(next);
    window.dispatchEvent(
      new CustomEvent(SITE_SETTINGS_UPDATED_EVENT, { detail: next }),
    );
  }

  function normalizeFormBeforeSave(form: BranchContactForm): BranchContactForm {
    const p1 = form.phone_1.trim();
    const p2 = form.phone_2.trim();
    let whatsapp_slot = form.whatsapp_slot;
    let footer_primary_slot = form.footer_primary_slot;
    if (!p1 && whatsapp_slot === 1) whatsapp_slot = p2 ? 2 : null;
    if (!p1 && footer_primary_slot === 1) footer_primary_slot = p2 ? 2 : null;
    if (!p2 && whatsapp_slot === 2) whatsapp_slot = p1 ? 1 : null;
    if (!p2 && footer_primary_slot === 2) footer_primary_slot = p1 ? 1 : null;
    return { ...form, whatsapp_slot, footer_primary_slot };
  }

  function validateForm(form: BranchContactForm): string | null {
    const p1 = form.phone_1.trim();
    const p2 = form.phone_2.trim();
    if (!p1 && !p2) return copy.validationAtLeastOnePhone;
    if (form.whatsapp_slot === 1 && !p1) return copy.validationSlotNeedsPhone;
    if (form.whatsapp_slot === 2 && !p2) return copy.validationSlotNeedsPhone;
    if (form.footer_primary_slot === 1 && !p1) return copy.validationSlotNeedsPhone;
    if (form.footer_primary_slot === 2 && !p2) return copy.validationSlotNeedsPhone;
    return null;
  }

  async function saveBranch(branchId: string) {
    const form = drafts[branchId];
    if (!form) return;
    const err = validateForm(form);
    if (err) {
      setMessage({ kind: "error", text: err });
      return;
    }
    setSavingId(branchId);
    setMessage(null);
    const normalized = normalizeFormBeforeSave(form);
    const result = await updateAdminBranchContact(branchId, formToApiBody(normalized));
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.saveFailed });
      return;
    }
    publish(result.settings);
    setMessage({ kind: "success", text: copy.saveSuccess });
  }

  async function resetBranch(branchId: string) {
    if (!window.confirm(copy.resetConfirm)) return;
    setSavingId(branchId);
    setMessage(null);
    const result = await updateAdminBranchContact(branchId, {
      phone_1: "",
      phone_1_type: "mobile",
      phone_2: "",
      phone_2_type: "landline",
      whatsapp_slot: null,
      footer_primary_slot: null,
    });
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.resetFailed });
      return;
    }
    publish(result.settings);
    setMessage({ kind: "success", text: copy.resetSuccess });
  }

  if (loading) {
    return (
      <div className="rounded border border-white/10 bg-secondary-dark/40 p-6 text-sm text-light/50">
        …
      </div>
    );
  }

  return (
    <section
      className="rounded border border-white/10 bg-secondary-dark/40 p-6"
      dir={rtl ? "rtl" : "ltr"}
    >
      <h2 className="font-heading text-lg font-bold text-light">{copy.title}</h2>
      <p className="mt-2 max-w-3xl text-sm text-light/55">{copy.subtitle}</p>
      <p className="mt-3 text-xs text-light/35">{copy.help}</p>

      {message && (
        <p
          className={`mt-4 text-sm ${message.kind === "success" ? "text-emerald-400/90" : "text-red-400/90"}`}
          role="status"
        >
          {message.text}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {branches.map((branch) => {
          const form = drafts[branch.id] ?? contactRecordToForm(null, branch);
          const overridden = hasStoredContact(settings, branch.id);
          const slotOpts = slotOptions(form, copy);

          const setSlot = (
            key: "whatsapp_slot" | "footer_primary_slot",
            raw: string,
          ) => {
            const v: ContactSlot | null =
              raw === "1" ? 1 : raw === "2" ? 2 : null;
            setDrafts((prev) => ({
              ...prev,
              [branch.id]: { ...form, [key]: v },
            }));
          };

          return (
            <div
              key={branch.id}
              className="space-y-3 rounded border border-white/10 bg-primary-dark/50 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-semibold text-gold">
                  {branch.name}
                </h3>
                <span className="text-[10px] text-light/35">
                  {overridden ? copy.currentCustom : copy.currentFallback}
                </span>
              </div>

              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gold/70">
                {copy.phone1Label}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="tel"
                  value={form.phone_1}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [branch.id]: { ...form, phone_1: e.target.value },
                    }))
                  }
                  className="min-w-0 flex-1 border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                  placeholder="+31 6 …"
                  autoComplete="tel"
                />
                <select
                  value={form.phone_1_type}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [branch.id]: {
                        ...form,
                        phone_1_type: e.target.value as "mobile" | "landline",
                      },
                    }))
                  }
                  className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                >
                  <option value="mobile">{copy.typeMobile}</option>
                  <option value="landline">{copy.typeLandline}</option>
                </select>
              </div>

              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gold/70">
                {copy.phone2Label}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="tel"
                  value={form.phone_2}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [branch.id]: { ...form, phone_2: e.target.value },
                    }))
                  }
                  className="min-w-0 flex-1 border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                  placeholder={copy.phone2Optional}
                  autoComplete="tel"
                />
                <select
                  value={form.phone_2_type}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [branch.id]: {
                        ...form,
                        phone_2_type: e.target.value as "mobile" | "landline",
                      },
                    }))
                  }
                  className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                >
                  <option value="mobile">{copy.typeMobile}</option>
                  <option value="landline">{copy.typeLandline}</option>
                </select>
              </div>

              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gold/70">
                {copy.whatsappSlotLabel}
              </label>
              <select
                value={form.whatsapp_slot?.toString() ?? ""}
                onChange={(e) => setSlot("whatsapp_slot", e.target.value)}
                className="w-full border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
              >
                {slotOpts.map((o) => (
                  <option key={`wa-${o.value}`} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>

              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gold/70">
                {copy.footerSlotLabel}
              </label>
              <select
                value={form.footer_primary_slot?.toString() ?? ""}
                onChange={(e) => setSlot("footer_primary_slot", e.target.value)}
                className="w-full border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
              >
                {slotOpts.map((o) => (
                  <option key={`ft-${o.value}`} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>

              <div
                className={`flex flex-wrap gap-2 pt-1 ${rtl ? "flex-row-reverse" : ""}`}
              >
                <button
                  type="button"
                  disabled={savingId === branch.id}
                  onClick={() => void saveBranch(branch.id)}
                  className="flex-1 border border-gold/50 bg-gold/15 px-3 py-2 text-xs font-semibold text-gold hover:bg-gold/25 disabled:opacity-40"
                >
                  {savingId === branch.id ? copy.saving : copy.save}
                </button>
                <button
                  type="button"
                  disabled={!overridden || savingId === branch.id}
                  onClick={() => void resetBranch(branch.id)}
                  className="flex-1 border border-white/20 px-3 py-2 text-xs font-semibold text-light/60 hover:bg-white/5 disabled:opacity-40"
                >
                  {copy.reset}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
