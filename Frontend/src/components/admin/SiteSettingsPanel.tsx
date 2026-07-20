/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import {
  ImageFileDropZone,
  type ImageFileDropZoneHandle,
} from "@/components/admin/ImageFileDropZone";
import {
  deleteAdminSiteLogo,
  fetchAdminSiteSettings,
  SITE_LOGO_UPDATED_EVENT,
  SITE_SETTINGS_UPDATED_EVENT,
  siteBrandWordmark,
  updateAdminBrandWordmark,
  uploadAdminSiteLogo,
  type SiteSettings,
} from "@/lib/api/site-settings";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import type { Dictionary } from "@/types";

type Copy = Dictionary["admin"]["siteSettings"];
type ShellCopy = Dictionary["admin"]["shell"];

export function SiteSettingsPanel({
  copy,
  shell,
}: {
  copy: Copy;
  shell: ShellCopy;
}) {
  const rtl = ADMIN_LAYOUT_RTL;
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const previewRef = useRef<string | null>(null);
  const [message, setMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);
  const [brandDraft, setBrandDraft] = useState("");
  const [brandSaving, setBrandSaving] = useState(false);
  const [brandMessage, setBrandMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);
  const logoDropRef = useRef<ImageFileDropZoneHandle>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminSiteSettings();
    setSettings(data);
    setLoading(false);
    if (!data) setMessage({ kind: "error", text: copy.loadFailed });
    else setBrandDraft(siteBrandWordmark(data));
  }, [copy.loadFailed]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function selectFile(next: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    setFile(next);
    if (!next) {
      previewRef.current = null;
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(next);
    previewRef.current = url;
    setPreviewUrl(url);
  }

  function publish(next: SiteSettings) {
    setSettings(next);
    window.dispatchEvent(new CustomEvent(SITE_LOGO_UPDATED_EVENT, { detail: next }));
    window.dispatchEvent(new CustomEvent(SITE_SETTINGS_UPDATED_EVENT, { detail: next }));
  }

  async function saveLogo() {
    if (!file) {
      setMessage({ kind: "error", text: copy.chooseFileFirst });
      return;
    }
    setSaving(true);
    setMessage(null);
    const result = await uploadAdminSiteLogo(file);
    setSaving(false);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.saveFailed });
      return;
    }
    selectFile(null);
    publish(result.settings);
    setMessage({ kind: "success", text: copy.saveSuccess });
  }

  async function removeLogo() {
    if (!window.confirm(copy.deleteConfirm)) return;
    setSaving(true);
    setMessage(null);
    const result = await deleteAdminSiteLogo();
    setSaving(false);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || copy.deleteFailed });
      return;
    }
    selectFile(null);
    publish(result.settings);
    setMessage({ kind: "success", text: copy.deleteSuccess });
  }

  async function saveBrand() {
    setBrandSaving(true);
    setBrandMessage(null);
    const result = await updateAdminBrandWordmark(brandDraft);
    setBrandSaving(false);
    if (!result.ok) {
      setBrandMessage({ kind: "error", text: result.detail || copy.brandSaveFailed });
      return;
    }
    publish(result.settings);
    setBrandDraft(siteBrandWordmark(result.settings));
    setBrandMessage({ kind: "success", text: copy.brandSaveSuccess });
  }

  async function resetBrand() {
    if (!window.confirm(copy.brandResetConfirm)) return;
    setBrandSaving(true);
    setBrandMessage(null);
    const result = await updateAdminBrandWordmark("");
    setBrandSaving(false);
    if (!result.ok) {
      setBrandMessage({ kind: "error", text: result.detail || copy.brandResetFailed });
      return;
    }
    publish(result.settings);
    setBrandDraft(siteBrandWordmark(result.settings));
    setBrandMessage({ kind: "success", text: copy.brandResetSuccess });
  }

  return (
    <div className={rtl ? "text-end" : ""}>
      <div className={`relative border-s-4 border-gold/50 ps-5 ${rtl ? "text-end" : ""}`}>
        <h1 className={`font-heading text-2xl font-bold text-light md:text-3xl ${rtl ? "tracking-normal" : ""}`}>
          {copy.title}
        </h1>
        <p className={`mt-2 max-w-2xl text-sm leading-relaxed text-light/55 ${rtl ? "ms-auto" : ""}`}>
          {copy.subtitle}
        </p>
      </div>

      <section className="mt-10 grid gap-6 border border-gold/20 bg-gradient-to-br from-secondary-dark/40 to-primary-dark/80 p-6 shadow-[inset_0_1px_0_rgba(198,167,106,0.12)] md:grid-cols-[260px_1fr] md:p-8">
        <div className="flex flex-col gap-3">
          <ImageFileDropZone
            ref={logoDropRef}
            accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
            disabled={loading || saving}
            dropLabel={shell.imageDropHere}
            onPickFile={(f) => selectFile(f)}
            innerClassName="flex aspect-square items-center justify-center border border-white/10 bg-black/25 p-8 transition-colors hover:border-gold/30"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt=""
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <SiteLogoImage
                initialSettings={settings}
                className="max-h-full max-w-full object-contain"
              />
            )}
          </ImageFileDropZone>
          <p className="text-xs leading-relaxed text-light/45">
            {settings?.logo_filename ? copy.currentCustom : copy.currentFallback}
          </p>
        </div>

        <div className="flex flex-col justify-between gap-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gold/75">
              {copy.uploadLabel}
            </label>
            <p className="mt-2 text-xs leading-relaxed text-light/50">
              {copy.uploadZoneHint}
            </p>
            <button
              type="button"
              disabled={loading || saving}
              onClick={() => logoDropRef.current?.open()}
              className="mt-3 w-full border border-white/10 bg-primary-dark px-3 py-2.5 text-sm font-semibold text-gold transition hover:border-gold/35 hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {shell.pickFromDevice}
            </button>
            <p className="mt-3 text-xs leading-relaxed text-light/45">
              {copy.help}
            </p>
          </div>

          {message ? (
            <p
              className={`text-sm ${message.kind === "success" ? "text-emerald-300" : "text-red-300"}`}
              role="status"
            >
              {message.text}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={loading || saving || !file}
              onClick={() => void saveLogo()}
              className="border border-gold/45 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold transition hover:bg-gold/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {saving ? copy.saving : copy.save}
            </button>
            <button
              type="button"
              disabled={loading || saving || !settings?.logo_filename}
              onClick={() => void removeLogo()}
              className="border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-semibold text-light/65 transition hover:border-red-400/40 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {copy.delete}
            </button>
          </div>
        </div>
      </section>

      <section className="mt-10 border border-gold/20 bg-gradient-to-br from-secondary-dark/40 to-primary-dark/80 p-6 shadow-[inset_0_1px_0_rgba(198,167,106,0.12)] md:p-8">
        <h2 className={`font-heading text-lg font-bold text-light ${rtl ? "tracking-normal" : ""}`}>
          {copy.brandTitle}
        </h2>
        <p className={`mt-2 max-w-2xl text-sm leading-relaxed text-light/55 ${rtl ? "ms-auto" : ""}`}>
          {copy.brandSubtitle}
        </p>
        <div className="mt-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-gold/75">
            {copy.brandLabel}
          </label>
          <input
            type="text"
            maxLength={32}
            value={brandDraft}
            disabled={loading || brandSaving}
            onChange={(e) => setBrandDraft(e.target.value)}
            className="mt-3 w-full max-w-md border border-white/10 bg-primary-dark px-3 py-2.5 text-sm uppercase tracking-widest text-light"
            autoComplete="off"
          />
          <p className="mt-3 max-w-xl text-xs leading-relaxed text-light/45">
            {copy.brandHelp}
          </p>
        </div>
        {brandMessage ? (
          <p
            className={`mt-4 text-sm ${brandMessage.kind === "success" ? "text-emerald-300" : "text-red-300"}`}
            role="status"
          >
            {brandMessage.text}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={loading || brandSaving}
            onClick={() => void saveBrand()}
            className="border border-gold/45 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold transition hover:bg-gold/20 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {brandSaving ? copy.brandSaving : copy.brandSave}
          </button>
          <button
            type="button"
            disabled={loading || brandSaving}
            onClick={() => void resetBrand()}
            className="border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-semibold text-light/65 transition hover:border-red-400/40 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {copy.brandReset}
          </button>
        </div>
      </section>
    </div>
  );
}
