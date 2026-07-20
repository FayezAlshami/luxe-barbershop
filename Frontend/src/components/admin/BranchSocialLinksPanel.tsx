"use client";

import { useCallback, useEffect, useState } from "react";
import { branches } from "@/lib/data/branches";
import {
  branchSocialUrls,
  fetchAdminSiteSettings,
  SITE_SETTINGS_UPDATED_EVENT,
  updateAdminBranchSocial,
  type SiteSettings,
} from "@/lib/api/site-settings";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import type { Dictionary } from "@/types";

type Copy = Dictionary["admin"]["branchSocialLinks"];

function hasStoredOverride(settings: SiteSettings | null, branchId: string): boolean {
  const o = settings?.branch_social_links?.[branchId];
  return Boolean(o?.instagram || o?.facebook);
}

export function BranchSocialLinksPanel({ copy }: { copy: Copy }) {
  const rtl = ADMIN_LAYOUT_RTL;
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, { instagram: string; facebook: string }>
  >({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);

  const syncDraftsFromSettings = useCallback((data: SiteSettings | null) => {
    if (!data) return;
    const next: Record<string, { instagram: string; facebook: string }> = {};
    for (const b of branches) {
      const u = branchSocialUrls(b, data);
      next[b.id] = { instagram: u.instagramUrl, facebook: u.facebookUrl };
    }
    setDrafts(next);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminSiteSettings();
    setSettings(data);
    syncDraftsFromSettings(data);
    setLoading(false);
    if (!data) setMessage({ kind: "error", text: copy.loadFailed });
  }, [copy.loadFailed, syncDraftsFromSettings]);

  useEffect(() => {
    void load();
  }, [load]);

  function publish(next: SiteSettings) {
    setSettings(next);
    syncDraftsFromSettings(next);
    window.dispatchEvent(
      new CustomEvent(SITE_SETTINGS_UPDATED_EVENT, { detail: next }),
    );
  }

  async function saveBranch(branchId: string) {
    const d = drafts[branchId];
    if (!d) return;
    setSavingId(branchId);
    setMessage(null);
    const result = await updateAdminBranchSocial(branchId, {
      instagram: d.instagram,
      facebook: d.facebook,
    });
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
    const result = await updateAdminBranchSocial(branchId, {
      instagram: "",
      facebook: "",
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
      <p className="mt-2 max-w-2xl text-sm text-light/55">{copy.subtitle}</p>
      <p className="mt-3 text-xs text-light/35">{copy.help}</p>

      {message && (
        <p
          className={`mt-4 text-sm ${message.kind === "success" ? "text-emerald-400/90" : "text-red-400/90"}`}
          role="status"
        >
          {message.text}
        </p>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {branches.map((branch) => {
          const d = drafts[branch.id] ?? { instagram: "", facebook: "" };
          const overridden = hasStoredOverride(settings, branch.id);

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
                {copy.instagramLabel}
              </label>
              <input
                type="url"
                value={d.instagram}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [branch.id]: { ...d, instagram: e.target.value },
                  }))
                }
                className="w-full border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                placeholder="https://"
                autoComplete="off"
              />
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-gold/70">
                {copy.facebookLabel}
              </label>
              <input
                type="url"
                value={d.facebook}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [branch.id]: { ...d, facebook: e.target.value },
                  }))
                }
                className="w-full border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                placeholder="https://"
                autoComplete="off"
              />
              <div className={`flex flex-wrap gap-2 ${rtl ? "flex-row-reverse" : ""}`}>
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
