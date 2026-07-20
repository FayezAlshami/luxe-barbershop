"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { getApiBaseUrl, apiAssetUrl } from "@/lib/api/base";
import { getAdminToken } from "@/lib/admin/auth-storage";
import {
  GalleryImageStudioModal,
  type StudioApplyResult,
} from "@/components/admin/GalleryImageStudioModal";
import {
  ImageFileDropZone,
  type ImageFileDropZoneHandle,
} from "@/components/admin/ImageFileDropZone";
import type { Dictionary } from "@/types";

type AdminGalleryItem = {
  id: string;
  src: string;
  filename: string;
  alt: string;
  width: number;
  height: number;
  category: string;
  sort_order: number;
  object_fit: string;
  created_at: string;
};

type GalleryCopy = Dictionary["admin"]["gallery"];
type ShellCopy = Dictionary["admin"]["shell"];

const CATEGORIES = ["haircut", "interior", "tools", "atmosphere"] as const;

function categoryLabel(cats: GalleryCopy["categories"], key: string): string {
  const k = key as keyof GalleryCopy["categories"];
  return cats[k] ?? key;
}

function objectFitLabel(t: GalleryCopy, fit: string): string {
  if (fit === "contain") return t.contain;
  if (fit === "cover") return t.cover;
  return fit;
}

async function authFetch(path: string, init: RequestInit = {}) {
  const token = getAdminToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
}

export function OurWorkGalleryManager({
  gallery: t,
  studio,
  shell,
  rtl = false,
}: {
  gallery: GalleryCopy;
  studio: Dictionary["admin"]["studio"];
  shell: ShellCopy;
  rtl?: boolean;
}) {
  const [items, setItems] = useState<AdminGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const pickDropRef = useRef<ImageFileDropZoneHandle>(null);
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(600);
  const [category, setCategory] = useState<string>("haircut");
  const [sortOrder, setSortOrder] = useState(0);
  const [objectFit, setObjectFit] = useState<"cover" | "contain">("cover");

  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);

  const [studioOpen, setStudioOpen] = useState(false);
  const [studioFile, setStudioFile] = useState<File | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await authFetch("/admin/gallery");
    if (res.status === 401) {
      setError(t.sessionExpired);
      setItems([]);
      return;
    }
    if (!res.ok) {
      setError(t.loadFailed);
      return;
    }
    const data = (await res.json()) as AdminGalleryItem[];
    setItems(data.map((item) => ({ ...item, src: apiAssetUrl(item.src) ?? item.src })));
  }, [t.sessionExpired, t.loadFailed]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      await load();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  useEffect(() => {
    if (!file) { setUploadPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setUploadPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function openStudioForNew(f: File) {
    setReplaceTargetId(null);
    setStudioFile(f);
    setStudioOpen(true);
  }

  function closeStudio() {
    setStudioOpen(false);
    setStudioFile(null);
    setReplaceTargetId(null);
  }

  async function handleStudioApply(result: StudioApplyResult) {
    if (replaceTargetId) {
      await handlePatch(
        replaceTargetId,
        {
          width: result.width,
          height: result.height,
          object_fit: result.objectFit,
        },
        result.file,
      );
      return;
    }
    setFile(result.file);
    setWidth(result.width);
    setHeight(result.height);
    setObjectFit(result.objectFit);
    if (!alt.trim()) setAlt(result.suggestedAlt);
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError(t.useStudioFirst);
      return;
    }
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("alt", alt);
    fd.append("width", String(width));
    fd.append("height", String(height));
    fd.append("category", category);
    fd.append("sort_order", String(sortOrder));
    fd.append("object_fit", objectFit);
    const res = await authFetch("/admin/gallery", { method: "POST", body: fd });
    setUploading(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(typeof d.detail === "string" ? d.detail : t.uploadFailed);
      return;
    }
    setFile(null);
    setAlt("");
    setWidth(800);
    setHeight(600);
    setSortOrder(0);
    await load();
  }

  async function handleDelete(id: string) {
    if (!window.confirm(t.deleteConfirm)) return;
    const res = await authFetch(`/admin/gallery/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError(t.deleteFailed);
      return;
    }
    await load();
  }

  async function handlePatch(
    id: string,
    patch: {
      alt?: string;
      width?: number;
      height?: number;
      category?: string;
      sort_order?: number;
      object_fit?: string;
    },
    replaceFile?: File | null,
  ): Promise<boolean> {
    let res: Response;
    if (replaceFile) {
      const fd = new FormData();
      fd.append("file", replaceFile);
      if (patch.alt !== undefined) fd.append("alt", patch.alt);
      if (patch.width !== undefined) fd.append("width", String(patch.width));
      if (patch.height !== undefined) fd.append("height", String(patch.height));
      if (patch.object_fit !== undefined)
        fd.append("object_fit", patch.object_fit);
      res = await authFetch(`/admin/gallery/${id}/replace`, {
        method: "POST",
        body: fd,
      });
    } else {
      res = await authFetch(`/admin/gallery/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alt: patch.alt ?? null,
          width: patch.width ?? null,
          height: patch.height ?? null,
          category: patch.category ?? null,
          sort_order: patch.sort_order ?? null,
          object_fit: patch.object_fit ?? null,
        }),
      });
    }
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      const msg =
        typeof d.detail === "string"
          ? d.detail
          : Array.isArray(d.detail)
            ? d.detail.map((x: { msg?: string }) => x.msg).join(" ")
            : `${t.updateFailed} (${res.status})`;
      setError(msg);
      return false;
    }
    setError(null);
    await load();
    return true;
  }

  const headingClass = rtl
    ? "mb-1 text-sm font-semibold tracking-normal text-gold/85"
    : "mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-gold/80";
  const btnPrimary = rtl
    ? "border border-gold/45 bg-gold/10 px-4 py-2.5 text-sm font-semibold text-gold transition hover:bg-gold/20"
    : "border border-gold/45 bg-gold/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-gold transition hover:bg-gold/20";
  const btnGhost = rtl
    ? "border border-white/20 px-3 py-2 text-xs font-medium text-light/60 hover:bg-white/5"
    : "border border-white/20 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-light/60 hover:bg-white/5";
  const btnSubmit = rtl
    ? "border border-gold/50 bg-gold/15 px-8 py-2.5 text-sm font-semibold text-gold hover:bg-gold/25 disabled:opacity-50"
    : "border border-gold/50 bg-gold/15 px-8 py-2.5 text-xs font-semibold uppercase tracking-wider text-gold hover:bg-gold/25 disabled:opacity-50";

  if (loading) {
    return <p className="text-sm text-light/45">{t.loading}</p>;
  }

  return (
    <div className={`space-y-10 ${rtl ? "text-end" : ""}`}>
      <GalleryImageStudioModal
        open={studioOpen}
        onClose={closeStudio}
        imageFile={studioFile}
        onApply={handleStudioApply}
        studio={studio}
        rtl={rtl}
      />

      {error && (
        <p className="text-sm text-red-400/90" role="alert">
          {error}
        </p>
      )}

      <div className="border border-gold/15 bg-primary-dark/50 p-5">
        <h3 className={headingClass}>{t.uploadImageTitle}</h3>
        <p
          className={`mb-4 max-w-2xl text-[11px] leading-relaxed text-light/40 ${rtl ? "ms-auto" : ""}`}
        >
          {t.uploadImageHint}
        </p>
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="space-y-3">
            <div
              className={`flex flex-wrap items-center gap-3 ${rtl ? "flex-row-reverse" : ""}`}
            >
              <button
                type="button"
                onClick={() => pickDropRef.current?.open()}
                className={btnPrimary}
              >
                {t.imageStudio}
              </button>
              {file && (
                <button
                  type="button"
                  onClick={() => {
                    setStudioFile(file);
                    setReplaceTargetId(null);
                    setStudioOpen(true);
                  }}
                  className={btnGhost}
                >
                  {t.adjustCrop}
                </button>
              )}
            </div>
            <ImageFileDropZone
              ref={pickDropRef}
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={uploading}
              dropLabel={shell.imageDropHere}
              onPickFile={(f) => openStudioForNew(f)}
              innerClassName={`flex min-h-[120px] flex-col items-center justify-center gap-3 border border-dashed border-white/12 bg-black/20 px-4 py-6 transition-colors hover:border-gold/35 ${rtl ? "text-end" : ""}`}
            >
              {file && uploadPreviewUrl ? (
                <div
                  className={`flex items-start gap-4 ${rtl ? "flex-row-reverse" : ""}`}
                >
                  <div className="relative h-32 w-48 shrink-0 overflow-hidden border border-gold/20 bg-[#070707]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={uploadPreviewUrl}
                      alt=""
                      className={
                        objectFit === "cover"
                          ? "h-full w-full object-cover"
                          : "h-full w-full object-contain"
                      }
                    />
                    <div className="absolute bottom-1.5 end-1.5 bg-black/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-gold/80 backdrop-blur-sm">
                      {objectFit}
                    </div>
                  </div>
                  <div
                    className={`text-[11px] text-light/40 ${rtl ? "text-end" : ""}`}
                    dir="ltr"
                  >
                    <p className="font-medium text-light/60">{file.name}</p>
                    <p className="mt-0.5">
                      {width} × {height} px
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="select-none text-3xl text-light/15">+</div>
                  <p
                    className={`max-w-xl text-center text-[11px] leading-relaxed text-light/40 ${rtl ? "ms-auto" : ""}`}
                  >
                    {t.uploadZoneHint}
                  </p>
                </>
              )}
            </ImageFileDropZone>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-light/45">{t.alt}</label>
              <input
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                className="w-full border border-white/10 bg-primary-dark px-2 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-light/45">
                {t.category}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-white/10 bg-primary-dark px-2 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(t.categories, c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-light/45">
                {t.sortOrder}
              </label>
              <div className="flex items-stretch">
                <button
                  type="button"
                  onClick={() => setSortOrder(Math.max(0, sortOrder - 1))}
                  className="border border-r-0 border-white/10 bg-primary-dark px-3 py-2 text-sm text-light/50 transition hover:bg-white/5 hover:text-light"
                >
                  −
                </button>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-full border border-white/10 bg-primary-dark px-2 py-2 text-center text-sm"
                />
                <button
                  type="button"
                  onClick={() => setSortOrder(sortOrder + 1)}
                  className="border border-l-0 border-white/10 bg-primary-dark px-3 py-2 text-sm text-light/50 transition hover:bg-white/5 hover:text-light"
                >
                  +
                </button>
              </div>
            </div>
          </div>
          <div className={`flex items-end ${rtl ? "justify-start" : ""}`}>
            <button
              type="submit"
              disabled={uploading || !file}
              className={btnSubmit}
            >
              {uploading ? t.uploading : t.uploadToGallery}
            </button>
          </div>
        </form>
      </div>

      <div>
        <h3 className={headingClass}>
          {t.currentImages} ({items.length})
        </h3>
        <ul className="space-y-6">
          {items.map((item) => (
            <GalleryRow
              key={item.id}
              item={item}
              t={t}
              shell={shell}
              rtl={rtl}
              onDelete={handleDelete}
              onPatch={handlePatch}
              onReplaceInStudio={(f) => {
                setReplaceTargetId(item.id);
                setStudioFile(f);
                setStudioOpen(true);
              }}
            />
          ))}
        </ul>
        {items.length === 0 && (
          <p className="text-sm text-light/40">{t.emptyState}</p>
        )}
      </div>
    </div>
  );
}

function GalleryRow({
  item,
  t,
  shell,
  rtl,
  onDelete,
  onPatch,
  onReplaceInStudio,
}: {
  item: AdminGalleryItem;
  t: GalleryCopy;
  shell: ShellCopy;
  rtl: boolean;
  onDelete: (id: string) => void;
  onPatch: (
    id: string,
    patch: {
      alt?: string;
      width?: number;
      height?: number;
      category?: string;
      sort_order?: number;
      object_fit?: string;
    },
    file?: File | null,
  ) => Promise<boolean>;
  onReplaceInStudio: (file: File) => void;
}) {
  const replaceDropRef = useRef<ImageFileDropZoneHandle>(null);
  const [alt, setAlt] = useState(item.alt);
  const [width, setWidth] = useState(item.width);
  const [height, setHeight] = useState(item.height);
  const [category, setCategory] = useState(item.category);
  const [sortOrder, setSortOrder] = useState(item.sort_order);
  const [objectFit, setObjectFit] = useState(item.object_fit);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  const labelClass = rtl
    ? "mb-1 block text-[10px] font-medium text-light/45"
    : "mb-1 block text-[10px] uppercase text-light/40";

  useEffect(() => {
    setAlt(item.alt);
    setWidth(item.width);
    setHeight(item.height);
    setCategory(item.category);
    setSortOrder(item.sort_order);
    setObjectFit(item.object_fit);
  }, [item]);

  async function save() {
    setSaving(true);
    setSavedFlash(false);
    try {
      const ok = await onPatch(item.id, {
        alt,
        width,
        height,
        category,
        sort_order: sortOrder,
        object_fit: objectFit,
      });
      if (ok) {
        setSavedFlash(true);
        window.setTimeout(() => setSavedFlash(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  }

  const rowBtn = rtl
    ? "border border-gold/40 bg-gold/10 py-2 text-xs font-semibold text-gold hover:bg-gold/20 disabled:opacity-50"
    : "border border-gold/40 bg-gold/10 py-2 text-xs font-semibold uppercase text-gold hover:bg-gold/20 disabled:opacity-50";
  const delBtn = rtl
    ? "border border-red-500/30 py-2 text-xs font-medium text-red-400/90 hover:bg-red-500/10"
    : "border border-red-500/30 py-2 text-xs uppercase text-red-400/90 hover:bg-red-500/10";

  return (
    <li className="overflow-hidden border border-white/10 bg-secondary-dark/40">
      <div
        className={`flex items-center justify-between border-b border-white/8 bg-primary-dark/40 px-4 py-2 ${rtl ? "flex-row-reverse" : ""}`}
      >
        <div className={`flex items-center gap-2 ${rtl ? "flex-row-reverse" : ""}`}>
          <span className="rounded-sm bg-gold/15 px-2 py-0.5 text-xs font-bold text-gold">
            #{sortOrder}
          </span>
          <span className="text-[10px] text-light/40">
            {categoryLabel(t.categories, category)}
          </span>
        </div>
        <p className="max-w-[200px] truncate text-[10px] text-light/25" dir="ltr">
          {item.filename}
        </p>
      </div>
      <div className="p-4">
      <div
        className={`flex flex-col gap-4 lg:flex-row ${rtl ? "lg:flex-row-reverse" : ""}`}
      >
        <div className="relative h-48 w-full shrink-0 lg:h-44 lg:w-60">
          <ImageFileDropZone
            ref={replaceDropRef}
            accept="image/jpeg,image/png,image/webp,image/gif"
            disabled={saving}
            dropLabel={shell.imageDropHere}
            onPickFile={onReplaceInStudio}
            innerClassName="relative h-48 w-full overflow-hidden border border-gold/20 bg-[#070707] lg:h-44 lg:w-60"
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              className={objectFit === "cover" ? "object-cover" : "object-contain"}
              sizes="240px"
              unoptimized
            />
            <div className="absolute bottom-1.5 end-1.5 flex items-center gap-1.5 rounded-sm bg-black/80 px-2 py-0.5 backdrop-blur-sm">
              <span className="text-[9px] font-semibold uppercase tracking-wider text-gold/80">
                {objectFit}
              </span>
            </div>
            <div className="absolute start-1.5 top-1.5 rounded-sm bg-black/70 px-1.5 py-0.5 text-[9px] text-light/40 backdrop-blur-sm">
              {item.width}×{item.height}
            </div>
          </ImageFileDropZone>
        </div>
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t.alt} value={alt} onChange={setAlt} labelClass={labelClass} />
          <Field
            label={t.width}
            type="number"
            value={width}
            onChange={(v) => setWidth(Number(v))}
            labelClass={labelClass}
          />
          <Field
            label={t.height}
            type="number"
            value={height}
            onChange={(v) => setHeight(Number(v))}
            labelClass={labelClass}
          />
          <div>
            <label className={labelClass}>{t.category}</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-white/10 bg-primary-dark px-2 py-1.5 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {categoryLabel(t.categories, c)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>{t.sort}</label>
            <div className="flex items-stretch">
              <button
                type="button"
                onClick={() => setSortOrder(Math.max(0, sortOrder - 1))}
                className="border border-r-0 border-white/10 bg-primary-dark px-2.5 py-1.5 text-sm text-light/50 transition hover:bg-white/5 hover:text-light"
              >
                −
              </button>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full border border-white/10 bg-primary-dark px-2 py-1.5 text-center text-sm"
              />
              <button
                type="button"
                onClick={() => setSortOrder(sortOrder + 1)}
                className="border border-l-0 border-white/10 bg-primary-dark px-2.5 py-1.5 text-sm text-light/50 transition hover:bg-white/5 hover:text-light"
              >
                +
              </button>
            </div>
          </div>
          <div>
            <label className={labelClass}>{t.objectFit}</label>
            <select
              value={objectFit}
              onChange={(e) => setObjectFit(e.target.value)}
              className="w-full border border-white/10 bg-primary-dark px-2 py-1.5 text-sm"
            >
              <option value="cover">{t.cover}</option>
              <option value="contain">{t.contain}</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="button"
              onClick={() => replaceDropRef.current?.open()}
              className={
                rtl
                  ? "border border-gold/30 bg-gold/5 px-3 py-2 text-xs font-semibold text-gold/90 hover:bg-gold/15"
                  : "border border-gold/30 bg-gold/5 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-gold/90 hover:bg-gold/15"
              }
            >
              {t.replaceInStudio}
            </button>
            <p className="mt-1 text-[9px] leading-relaxed text-light/30">
              {t.replaceHint}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 lg:w-36">
          {savedFlash && (
            <p
              className={
                rtl
                  ? "text-center text-[10px] font-semibold text-emerald-400/90"
                  : "text-center text-[10px] font-medium uppercase tracking-wider text-emerald-400/90"
              }
            >
              {t.saved}
            </p>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className={rowBtn}
          >
            {saving ? t.saving : t.save}
          </button>
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className={delBtn}
          >
            {t.delete}
          </button>
        </div>
      </div>
      </div>
    </li>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  labelClass,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  labelClass: string;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-white/10 bg-primary-dark px-2 py-1.5 text-sm"
      />
    </div>
  );
}
