/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useState } from "react";
import { branches } from "@/lib/data/branches";
import {
  apiAssetUrl,
  deleteAdminBranchSectionImage,
  fetchAdminSiteSettings,
  SITE_SETTINGS_UPDATED_EVENT,
  uploadAdminBranchSectionImage,
  withBasePath,
  type SiteSettings,
} from "@/lib/api/site-settings";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import type { Dictionary } from "@/types";
import { ImageFileDropZone } from "@/components/admin/ImageFileDropZone";

type Copy = Dictionary["admin"]["branchSectionImages"];
type ShellCopy = Dictionary["admin"]["shell"];

function publicBranchFallbackSrc(fallback: string): string {
  if (/^https?:\/\//i.test(fallback)) return fallback;
  const p = fallback.startsWith("/") ? fallback : `/${fallback}`;
  return withBasePath(p);
}

function displaySrc(
  settings: SiteSettings | null,
  branchId: string,
  fallback: string,
): string {
  const custom = settings?.branch_section_images?.[branchId];
  if (custom) return apiAssetUrl(custom) ?? publicBranchFallbackSrc(fallback);
  return publicBranchFallbackSrc(fallback);
}

export function BranchSectionImagesPanel({
  copy,
  shell,
}: {
  copy: Copy;
  shell: ShellCopy;
}) {
  const rtl = ADMIN_LAYOUT_RTL;
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminSiteSettings();
    setSettings(data);
    setLoading(false);
    if (!data) setMessage({ kind: "error", text: copy.loadFailed });
  }, [copy.loadFailed]);

  useEffect(() => {
    void load();
  }, [load]);

  function publish(next: SiteSettings) {
    setSettings(next);
    window.dispatchEvent(
      new CustomEvent(SITE_SETTINGS_UPDATED_EVENT, { detail: next }),
    );
  }

  async function saveBranch(branchId: string) {
    const f = files[branchId];
    if (!f) {
      setMessage({ kind: "error", text: copy.chooseFileFirst });
      return;
    }
    setSavingId(branchId);
    setMessage(null);
    const result = await uploadAdminBranchSectionImage(branchId, f);
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.saveFailed });
      return;
    }
    publish(result.settings);
    setFiles((prev) => ({ ...prev, [branchId]: null }));
    setMessage({ kind: "success", text: copy.saveSuccess });
  }

  async function resetBranch(branchId: string) {
    if (!window.confirm(copy.resetConfirm)) return;
    setSavingId(branchId);
    setMessage(null);
    const result = await deleteAdminBranchSectionImage(branchId);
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
          const customUrl = settings?.branch_section_images?.[branch.id];
          const hasCustom = Boolean(customUrl);
          const src = displaySrc(settings, branch.id, branch.image);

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
                  {hasCustom ? copy.currentCustom : copy.currentFallback}
                </span>
              </div>
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded border border-white/10 bg-black">
                <img
                  src={src}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
              <ImageFileDropZone
                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                disabled={savingId === branch.id}
                dropLabel={shell.imageDropHere}
                onPickFile={(f) =>
                  setFiles((prev) => ({ ...prev, [branch.id]: f }))
                }
                innerClassName="flex min-h-[72px] flex-col items-center justify-center gap-2 rounded border border-dashed border-white/15 bg-black/20 px-3 py-4 text-center transition-colors hover:border-gold/35"
              >
                <p className="text-[11px] leading-snug text-light/50">
                  {copy.uploadZoneHint}
                </p>
                {files[branch.id] ? (
                  <p className="truncate text-[10px] font-medium text-gold/80" dir="ltr">
                    {files[branch.id]!.name}
                  </p>
                ) : null}
              </ImageFileDropZone>
              <div className={`flex flex-wrap gap-2 ${rtl ? "flex-row-reverse" : ""}`}>
                <button
                  type="button"
                  disabled={!files[branch.id] || savingId === branch.id}
                  onClick={() => void saveBranch(branch.id)}
                  className="flex-1 border border-gold/50 bg-gold/15 px-3 py-2 text-xs font-semibold text-gold hover:bg-gold/25 disabled:opacity-40"
                >
                  {savingId === branch.id ? copy.saving : copy.save}
                </button>
                <button
                  type="button"
                  disabled={!hasCustom || savingId === branch.id}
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
