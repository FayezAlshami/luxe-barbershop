"use client";

import { useCallback, useEffect, useState } from "react";
import Cropper, { Area, Point } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import { Sparkles, X } from "lucide-react";
import {
  altFromFilename,
  blobToJpegFile,
  renderCroppedImage,
} from "@/lib/admin/crop-image";
import type { Dictionary } from "@/types";

export type StudioApplyResult = {
  file: File;
  width: number;
  height: number;
  objectFit: "cover" | "contain";
  suggestedAlt: string;
};

type StudioCopy = Dictionary["admin"]["studio"];

const ASPECT_PRESETS: { id: string; label: string; ratio?: number }[] = [
  { id: "free", label: "" },
  { id: "1", label: "1:1", ratio: 1 },
  { id: "4-5", label: "4:5", ratio: 4 / 5 },
  { id: "3-2", label: "3:2", ratio: 3 / 2 },
  { id: "16-9", label: "16:9", ratio: 16 / 9 },
  { id: "2-3", label: "2:3", ratio: 2 / 3 },
];

const EXPORT_MAX: { v: number; label: string }[] = [
  { v: 1200, label: "1200 px" },
  { v: 1600, label: "1600 px" },
  { v: 1920, label: "1920 px" },
  { v: 2560, label: "2560 px" },
];

function PreviewFrame({
  label,
  aspectCss,
  previewUrl,
  objectFit,
  rtl,
}: {
  label: string;
  aspectCss: string;
  previewUrl: string | null;
  objectFit: "cover" | "contain";
  rtl: boolean;
}) {
  const cap = rtl
    ? "text-[9px] font-semibold tracking-normal text-gold/55"
    : "text-[9px] font-semibold uppercase tracking-[0.15em] text-gold/55";
  return (
    <div className="space-y-1">
      <p className={cap}>{label}</p>
      <div
        className="relative w-full overflow-hidden rounded-sm border border-gold/25 bg-[#070707] shadow-[inset_0_0_32px_rgba(0,0,0,0.65)] ring-1 ring-white/5"
        style={{ aspectRatio: aspectCss }}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- dynamic blob preview
          <img
            src={previewUrl}
            alt=""
            className={
              objectFit === "cover"
                ? "h-full w-full object-cover"
                : "h-full w-full object-contain"
            }
          />
        ) : (
          <div className="flex h-full min-h-[48px] items-center justify-center text-[10px] text-light/20">
            …
          </div>
        )}
      </div>
    </div>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  imageFile: File | null;
  onApply: (result: StudioApplyResult) => void | Promise<void>;
  studio: StudioCopy;
  rtl?: boolean;
};

export function GalleryImageStudioModal({
  open,
  onClose,
  imageFile,
  onApply,
  studio,
  rtl = false,
}: Props) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspectKey, setAspectKey] = useState("3-2");
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [objectFit, setObjectFit] = useState<"cover" | "contain">("cover");
  const [maxLongEdge, setMaxLongEdge] = useState(1920);
  const [quality, setQuality] = useState(0.88);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const aspect =
    ASPECT_PRESETS.find((p) => p.id === aspectKey)?.ratio ?? undefined;

  const sectionCap = rtl
    ? "mb-2 text-[10px] font-semibold tracking-normal text-gold/60"
    : "mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold/60";
  const lbl = rtl
    ? "mb-1 block text-[10px] font-medium tracking-normal text-light/40"
    : "mb-1 block text-[10px] uppercase tracking-wider text-light/40";
  const chip = rtl
    ? "rounded-sm border px-2.5 py-1.5 text-[10px] font-semibold tracking-normal transition"
    : "rounded-none border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition";
  const fitBtn = rtl
    ? "flex-1 border py-2 text-[10px] font-semibold tracking-normal"
    : "flex-1 border py-2 text-[10px] font-semibold uppercase tracking-wider";
  const footerBtn = rtl
    ? "flex-1 border border-white/20 py-2.5 text-xs font-semibold text-light/60 hover:bg-white/5"
    : "flex-1 border border-white/20 py-2.5 text-xs font-semibold uppercase tracking-wider text-light/60 hover:bg-white/5";
  const footerGold = rtl
    ? "flex-1 border border-gold/50 bg-gold/15 py-2.5 text-xs font-semibold text-gold hover:bg-gold/25 disabled:opacity-40"
    : "flex-1 border border-gold/50 bg-gold/15 py-2.5 text-xs font-semibold uppercase tracking-wider text-gold hover:bg-gold/25 disabled:opacity-40";

  useEffect(() => {
    if (!open || !imageFile) {
      setImageSrc(null);
      return;
    }
    const u = URL.createObjectURL(imageFile);
    setImageSrc(u);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setPreviewUrl(null);
    setError(null);
    return () => URL.revokeObjectURL(u);
  }, [open, imageFile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  useEffect(() => {
    if (!imageSrc || !croppedAreaPixels || !open) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    let cancelled = false;
    const debounceTimer = window.setTimeout(async () => {
      try {
        const { blob } = await renderCroppedImage(
          imageSrc,
          croppedAreaPixels,
          720,
          0.82,
        );
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      } catch {
        if (!cancelled) setPreviewUrl(null);
      }
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(debounceTimer);
    };
  }, [imageSrc, croppedAreaPixels, open]);

  async function handleApply() {
    if (!imageSrc || !croppedAreaPixels || !imageFile) {
      setError(studio.adjustCropFirst);
      return;
    }
    setApplying(true);
    setError(null);
    try {
      const { blob, width, height } = await renderCroppedImage(
        imageSrc,
        croppedAreaPixels,
        maxLongEdge,
        quality,
      );
      const file = blobToJpegFile(blob, imageFile.name);
      await onApply({
        file,
        width,
        height,
        objectFit,
        suggestedAlt: altFromFilename(imageFile.name),
      });
      onClose();
    } catch {
      setError(studio.processFailed);
    } finally {
      setApplying(false);
    }
  }

  if (!open || !imageFile) return null;

  function aspectLabel(p: (typeof ASPECT_PRESETS)[number]): string {
    return p.id === "free" ? studio.aspectFree : p.label;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
      dir={rtl ? "rtl" : "ltr"}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gallery-studio-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        aria-label={studio.close}
        onClick={onClose}
      />
      <div className="relative flex max-h-[min(96vh,920px)] w-full max-w-6xl flex-col overflow-hidden border border-gold/20 bg-[#0c0c0c] shadow-[0_0_80px_rgba(0,0,0,0.85)] max-sm:max-h-[100dvh]">
        <header
          className={`flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5 ${rtl ? "flex-row-reverse" : ""}`}
        >
          <div
            className={`flex items-center gap-2 ${rtl ? "flex-row-reverse text-end" : ""}`}
          >
            <Sparkles className="h-4 w-4 shrink-0 text-gold" strokeWidth={1.5} />
            <div>
              <h2
                id="gallery-studio-title"
                className={`font-heading text-sm font-bold text-light ${rtl ? "tracking-normal" : "tracking-wide"}`}
              >
                {studio.title}
              </h2>
              <p className="text-[10px] leading-relaxed text-light/40">
                {studio.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-2 text-light/50 transition hover:bg-white/5 hover:text-gold"
            aria-label={studio.closeStudio}
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div
          className={`flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden lg:flex-row lg:overflow-hidden ${rtl ? "lg:flex-row-reverse" : ""}`}
        >
          <div className="relative min-h-[240px] flex-1 bg-[#050505] lg:min-h-[420px]">
            {imageSrc && (
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
                objectFit="contain"
                showGrid
                classes={{
                  containerClassName: "!bg-[#050505]",
                  cropAreaClassName:
                    "!border-gold/40 !shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]",
                  mediaClassName: "!max-h-full",
                }}
              />
            )}
            <div
              className={`absolute bottom-3 left-3 right-3 flex flex-wrap items-center gap-2 rounded border border-white/10 bg-black/80 px-3 py-2 text-[10px] text-light/50 backdrop-blur-sm ${rtl ? "flex-row-reverse" : ""}`}
            >
              <span
                className={
                  rtl
                    ? "font-medium text-gold/70"
                    : "uppercase tracking-wider text-gold/70"
                }
              >
                {studio.zoom}
              </span>
              <input
                type="range"
                min={1}
                max={3}
                step={0.02}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="h-1 min-w-[120px] flex-1 accent-gold"
              />
            </div>
          </div>

          <aside
            className={`flex w-full shrink-0 flex-col gap-4 border-t border-white/10 p-4 lg:w-[340px] lg:max-h-none lg:overflow-y-auto lg:border-t-0 ${rtl ? "lg:border-r" : "lg:border-l"}`}
          >
            <div className={rtl ? "text-end" : ""}>
              <p className={sectionCap}>{studio.aspect}</p>
              <div className={`flex flex-wrap gap-1.5 ${rtl ? "justify-end" : ""}`}>
                {ASPECT_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setAspectKey(p.id)}
                    className={`${chip} ${
                      aspectKey === p.id
                        ? "border-gold bg-gold/15 text-gold"
                        : "border-white/15 text-light/50 hover:border-gold/30 hover:text-light/75"
                    }`}
                  >
                    {aspectLabel(p)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className={rtl ? "text-end" : ""}>
                <label className={lbl}>{studio.maxExport}</label>
                <select
                  value={maxLongEdge}
                  onChange={(e) => setMaxLongEdge(Number(e.target.value))}
                  className="w-full border border-white/15 bg-primary-dark px-2 py-2 text-xs text-light"
                >
                  {EXPORT_MAX.map((o) => (
                    <option key={o.v} value={o.v}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={rtl ? "text-end" : ""}>
                <label className={lbl}>{studio.jpegQuality}</label>
                <input
                  type="range"
                  min={0.7}
                  max={0.98}
                  step={0.02}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="mt-2 w-full accent-gold"
                />
                <p className="text-[10px] text-light/35">
                  {Math.round(quality * 100)}%
                </p>
              </div>
            </div>

            <div className={rtl ? "text-end" : ""}>
              <p className={sectionCap}>{studio.publicLayout}</p>
              <div className={`flex gap-2 ${rtl ? "flex-row-reverse" : ""}`}>
                <button
                  type="button"
                  onClick={() => setObjectFit("cover")}
                  className={`${fitBtn} ${
                    objectFit === "cover"
                      ? "border-gold bg-gold/10 text-gold"
                      : "border-white/15 text-light/45"
                  }`}
                >
                  {studio.cover}
                </button>
                <button
                  type="button"
                  onClick={() => setObjectFit("contain")}
                  className={`${fitBtn} ${
                    objectFit === "contain"
                      ? "border-gold bg-gold/10 text-gold"
                      : "border-white/15 text-light/45"
                  }`}
                >
                  {studio.contain}
                </button>
              </div>
              <p className="mt-1.5 text-[9px] leading-relaxed text-light/35">
                {studio.layoutHint}
              </p>
            </div>

            <div className={rtl ? "text-end" : ""}>
              <p className={sectionCap}>{studio.liveFrames}</p>
              <div className="space-y-2">
                <PreviewFrame
                  label={studio.wide}
                  aspectCss="16 / 9"
                  previewUrl={previewUrl}
                  objectFit={objectFit}
                  rtl={rtl}
                />
                <div className="grid grid-cols-2 gap-2">
                  <PreviewFrame
                    label={studio.square}
                    aspectCss="1 / 1"
                    previewUrl={previewUrl}
                    objectFit={objectFit}
                    rtl={rtl}
                  />
                  <PreviewFrame
                    label={studio.portrait}
                    aspectCss="3 / 4"
                    previewUrl={previewUrl}
                    objectFit={objectFit}
                    rtl={rtl}
                  />
                </div>
              </div>
            </div>

            {croppedAreaPixels && (
              <p
                className={`text-[10px] text-light/40 ${rtl ? "text-end" : ""}`}
              >
                {studio.cropRegion}{" "}
                <span className="font-mono text-gold/80" dir="ltr">
                  {Math.round(croppedAreaPixels.width)} ×{" "}
                  {Math.round(croppedAreaPixels.height)} px
                </span>{" "}
                {studio.scaledOnExport}
              </p>
            )}

            {error && (
              <p className="text-xs text-red-400/90" role="alert">
                {error}
              </p>
            )}
          </aside>
        </div>

        <footer
          className={`flex shrink-0 gap-2 border-t border-white/10 bg-[#0c0c0c] px-4 py-3 sm:px-5 ${rtl ? "flex-row-reverse" : ""}`}
        >
          <button type="button" onClick={onClose} className={footerBtn}>
            {studio.cancel}
          </button>
          <button
            type="button"
            disabled={!croppedAreaPixels || applying}
            onClick={handleApply}
            className={footerGold}
          >
            {applying ? studio.processing : studio.useImage}
          </button>
        </footer>
      </div>
    </div>
  );
}
