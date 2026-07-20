"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X, Expand } from "lucide-react";
import { getApiBaseUrl } from "@/lib/api/base";
import { getAdminToken } from "@/lib/admin/auth-storage";
import type { Dictionary } from "@/types";
import { ImageFileDropZone } from "@/components/admin/ImageFileDropZone";

type DisplayMode = "portrait" | "landscape";

type AdminReviewItem = {
  id: string;
  src: string;
  filename: string;
  reviewer_name: string;
  sort_order: number;
  display_mode: DisplayMode;
  created_at: string;
};

type ReviewsCopy = Dictionary["admin"]["reviews"];
type ShellCopy = Dictionary["admin"]["shell"];

async function authFetch(path: string, init: RequestInit = {}) {
  const token = getAdminToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
}

/* ── Mode Toggle ──────────────────────────────────────────────────── */
function ModeToggle({
  value,
  onChange,
  t,
}: {
  value: DisplayMode;
  onChange: (m: DisplayMode) => void;
  t: ReviewsCopy;
}) {
  return (
    <div className="flex gap-2">
      {(["portrait", "landscape"] as DisplayMode[]).map((mode) => {
        const active = value === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            className={`relative flex flex-col items-center gap-2 px-5 py-3 border transition-all duration-200 ${
              active
                ? "border-gold/60 bg-gold/8 text-gold"
                : "border-white/10 bg-white/[0.02] text-light/35 hover:border-white/25 hover:text-light/60"
            }`}
          >
            {/* Mode icon */}
            <svg
              viewBox="0 0 32 32"
              className="w-8 h-8"
              fill="none"
              aria-hidden
            >
              {mode === "portrait" ? (
                /* Tall rectangle */
                <>
                  <rect
                    x="9" y="3" width="14" height="26"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    fill={active ? "rgba(198,167,106,0.08)" : "none"}
                  />
                  {/* Camera dots */}
                  <circle cx="16" cy="7" r="1" fill="currentColor" />
                  <line x1="12" y1="26" x2="20" y2="26" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </>
              ) : (
                /* Wide rectangle */
                <>
                  <rect
                    x="2" y="9" width="28" height="14"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    fill={active ? "rgba(198,167,106,0.08)" : "none"}
                  />
                  {/* Lens */}
                  <circle cx="16" cy="16" r="3" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="16" cy="16" r="1.2" fill="currentColor" />
                </>
              )}
            </svg>
            <span className="text-[10px] font-semibold uppercase tracking-wider">
              {t[mode]}
            </span>
            {active && (
              <motion.div
                layoutId="mode-active-dot"
                className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-gold"
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ── Preview Lightbox ─────────────────────────────────────────────── */
function PreviewModal({
  item,
  onClose,
  t,
}: {
  item: AdminReviewItem;
  onClose: () => void;
  t: ReviewsCopy;
}) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const isLandscape = item.display_mode === "landscape";

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/92 backdrop-blur-lg" />

      {/* Ambient glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          width: isLandscape ? 700 : 400,
          height: isLandscape ? 400 : 700,
          background: "radial-gradient(ellipse at center, rgba(198,167,106,0.06) 0%, transparent 70%)",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
        }}
      />

      {/* Modal */}
      <motion.div
        className="relative z-10 flex flex-col w-full"
        style={{ maxWidth: isLandscape ? 820 : 460 }}
        initial={{ scale: 0.88, opacity: 0, y: 28 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 16 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Top bar ── */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#0f0f0f] border border-b-0 border-gold/15">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mode pill */}
            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest border ${
                isLandscape
                  ? "border-sky-400/40 text-sky-400/80 bg-sky-400/5"
                  : "border-gold/40 text-gold/80 bg-gold/5"
              }`}
            >
              {/* Tiny icon */}
              <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 shrink-0" fill="none">
                {isLandscape ? (
                  <rect x="0.5" y="2.5" width="11" height="7" rx="1" stroke="currentColor" strokeWidth="1" />
                ) : (
                  <rect x="3.5" y="0.5" width="5" height="11" rx="1" stroke="currentColor" strokeWidth="1" />
                )}
              </svg>
              {isLandscape ? t.landscape : t.portrait}
            </span>
            {item.reviewer_name && (
              <span className="text-sm font-medium text-light/75 truncate">{item.reviewer_name}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 flex items-center justify-center w-7 h-7 border border-white/12 text-light/40 hover:border-gold/40 hover:text-gold transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* ── Image ── */}
        <div
          className="relative w-full bg-[#080808] border border-t-0 border-b-0 border-gold/15 overflow-hidden"
          style={{
            aspectRatio: isLandscape ? "4/3" : "9/16",
            maxHeight: "72vh",
          }}
        >
          {/* Top shine */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/35 to-transparent z-10 pointer-events-none" />
          {/* Bottom shine */}
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/15 to-transparent z-10 pointer-events-none" />

          <Image
            src={item.src}
            alt={item.reviewer_name || "Review preview"}
            fill
            className="object-contain"
            sizes="(max-width: 768px) 95vw, 820px"
            unoptimized
          />
        </div>

        {/* ── Bottom bar ── */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#0f0f0f] border border-t-0 border-gold/15">
          <div className="flex items-center gap-3 text-[10px] text-light/25 font-mono truncate">
            <span>Sort: {item.sort_order}</span>
            <span className="text-light/10">·</span>
            <span className="truncate">{item.filename}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider border border-white/10 text-light/45 hover:border-gold/30 hover:text-gold transition"
          >
            {t.previewClose}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── Main Component ───────────────────────────────────────────────── */
export function ReviewsManager({
  reviews: t,
  shell,
}: {
  reviews: ReviewsCopy;
  shell: ShellCopy;
}) {
  const [items, setItems] = useState<AdminReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [reviewerName, setReviewerName] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [displayMode, setDisplayMode] = useState<DisplayMode>("portrait");

  // Per-item editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSort, setEditSort] = useState(0);
  const [editMode, setEditMode] = useState<DisplayMode>("portrait");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  // Lightbox
  const [previewItem, setPreviewItem] = useState<AdminReviewItem | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await authFetch("/admin/reviews");
    if (!res.ok) { setError(t.loadFailed); setItems([]); setLoading(false); return; }
    setItems(await res.json());
    setLoading(false);
  }, [t.loadFailed]);

  useEffect(() => { void load(); }, [load]);

  function applyPickedFile(f: File) {
    setFile(f);
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(f);
    });
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("reviewer_name", reviewerName);
    fd.append("sort_order", String(sortOrder));
    fd.append("display_mode", displayMode);
    const res = await authFetch("/admin/reviews", { method: "POST", body: fd });
    setUploading(false);
    if (!res.ok) { setError(t.uploadFailed); return; }
    setFile(null);
    if (preview) { URL.revokeObjectURL(preview); setPreview(null); }
    setReviewerName("");
    setSortOrder(0);
    setDisplayMode("portrait");
    void load();
  }

  function startEdit(item: AdminReviewItem) {
    setEditingId(item.id);
    setEditName(item.reviewer_name);
    setEditSort(item.sort_order);
    setEditMode(item.display_mode ?? "portrait");
  }

  async function handleSave(id: string) {
    setSavingId(id);
    const res = await authFetch(`/admin/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewer_name: editName, sort_order: editSort, display_mode: editMode }),
    });
    setSavingId(null);
    if (!res.ok) { setError(t.updateFailed); return; }
    setSavedId(id);
    setTimeout(() => setSavedId(null), 2000);
    setEditingId(null);
    void load();
  }

  async function handleDelete(id: string) {
    if (!window.confirm(t.deleteConfirm)) return;
    const res = await authFetch(`/admin/reviews/${id}`, { method: "DELETE" });
    if (!res.ok) { setError(t.deleteFailed); return; }
    void load();
  }

  return (
    <>
      <div className="space-y-8">
        {/* Title */}
        <div>
          <h2 className="font-heading text-2xl font-bold text-light">{t.title}</h2>
          <p className="mt-1 text-sm text-light/50">{t.subtitle}</p>
        </div>

        {error && (
          <p className="rounded border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        {/* ── Upload form ── */}
        <div className="relative border border-white/8 bg-secondary-dark/40 p-6 space-y-5">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent" />
          <p className="text-xs font-semibold uppercase tracking-widest text-gold/70">{t.upload}</p>

          {/* File picker + drag-and-drop */}
          <ImageFileDropZone
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            dropLabel={shell.imageDropHere}
            onPickFile={applyPickedFile}
            innerClassName="flex flex-col items-center justify-center gap-3 border border-dashed border-white/15 py-8 transition-colors hover:border-gold/40"
          >
            {preview ? (
              <div
                className="relative transition-all duration-300"
                style={
                  displayMode === "landscape"
                    ? { width: 260, height: 195 }
                    : { width: 120, height: 160 }
                }
              >
                <Image
                  src={preview}
                  alt="Preview"
                  fill
                  className="object-contain"
                  sizes="260px"
                  unoptimized
                />
              </div>
            ) : (
              <>
                <div className="select-none text-3xl text-light/15">+</div>
                <p className="max-w-md px-4 text-center text-xs text-light/40">
                  {t.uploadZoneHint}
                </p>
              </>
            )}
          </ImageFileDropZone>

          {/* Display mode + Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Left: mode toggle */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-wider text-light/40">{t.displayMode}</label>
              <ModeToggle value={displayMode} onChange={setDisplayMode} t={t} />
            </div>

            {/* Right: name + sort */}
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-wider text-light/40">{t.reviewerName}</label>
                <input
                  type="text"
                  value={reviewerName}
                  onChange={e => setReviewerName(e.target.value)}
                  className="w-full border border-white/10 bg-black/30 px-3 py-2 text-sm text-light placeholder:text-light/25 focus:border-gold/40 focus:outline-none"
                  placeholder="e.g. Ahmed K."
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-wider text-light/40">{t.sortOrder}</label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={e => setSortOrder(Number(e.target.value))}
                  className="w-full border border-white/10 bg-black/30 px-3 py-2 text-sm text-light focus:border-gold/40 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!file || uploading}
            onClick={() => void handleUpload()}
            className="border border-gold/50 bg-gold/10 px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-gold transition hover:bg-gold/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {uploading ? t.uploading : t.upload}
          </button>
        </div>

        {/* ── Image grid ── */}
        {loading ? (
          <p className="text-sm text-light/50">{t.loading}</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-light/40 py-8 text-center border border-white/5">{t.empty}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map(item => {
              const isLandscape = item.display_mode === "landscape";
              return (
                <div key={item.id} className="border border-white/8 bg-secondary-dark/30 overflow-hidden">
                  {/* ── Thumbnail ── */}
                  <div
                    className="relative w-full group cursor-pointer"
                    style={{ aspectRatio: isLandscape ? "4/3" : "2/3" }}
                    onClick={() => setPreviewItem(item)}
                  >
                    <Image
                      src={item.src}
                      alt={item.reviewer_name || "Review"}
                      fill
                      className="object-contain bg-black/50"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      unoptimized
                    />

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-200 flex items-center justify-center">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        whileHover={{ opacity: 1, scale: 1 }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center gap-1.5 bg-black/75 backdrop-blur-sm px-3 py-1.5 border border-gold/35 text-[10px] font-semibold uppercase tracking-wider text-gold"
                      >
                        <Expand className="w-3 h-3" />
                        Preview
                      </motion.div>
                    </div>

                    {/* Mode badge */}
                    <div
                      className={`absolute top-2 left-2 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest backdrop-blur-sm border ${
                        isLandscape
                          ? "bg-sky-950/80 border-sky-400/30 text-sky-400/80"
                          : "bg-black/70 border-gold/25 text-gold/70"
                      }`}
                    >
                      {isLandscape ? "4:3" : "9:16"}
                    </div>
                  </div>

                  {/* ── Edit fields ── */}
                  <div className="p-3 space-y-3">
                    {editingId === item.id ? (
                      <>
                        <input
                          type="text"
                          value={editName}
                          onChange={e => setEditName(e.target.value)}
                          className="w-full border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-light focus:border-gold/40 focus:outline-none"
                          placeholder={t.reviewerName}
                        />
                        <input
                          type="number"
                          value={editSort}
                          onChange={e => setEditSort(Number(e.target.value))}
                          className="w-full border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-light focus:border-gold/40 focus:outline-none"
                        />
                        <div className="space-y-1.5">
                          <p className="text-[10px] uppercase tracking-wider text-light/30">{t.displayMode}</p>
                          <ModeToggle value={editMode} onChange={setEditMode} t={t} />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={savingId === item.id}
                            onClick={() => void handleSave(item.id)}
                            className="flex-1 border border-gold/40 bg-gold/10 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gold hover:bg-gold/20 disabled:opacity-50"
                          >
                            {savingId === item.id ? t.saving : savedId === item.id ? t.saved : t.save}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="border border-white/10 px-3 py-1.5 text-[11px] text-light/50 hover:text-light/80"
                          >
                            ✕
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-light truncate">
                            {item.reviewer_name || <span className="text-light/25 italic">—</span>}
                          </p>
                          <p className="text-[10px] text-light/30">Sort: {item.sort_order}</p>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-light/50 hover:border-gold/40 hover:text-gold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            className="border border-red-500/25 px-2.5 py-1 text-[10px] uppercase tracking-wider text-red-400/70 hover:border-red-400/50 hover:text-red-400"
                          >
                            {t.delete}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Lightbox ── */}
      <AnimatePresence>
        {previewItem && (
          <PreviewModal
            item={previewItem}
            onClose={() => setPreviewItem(null)}
            t={t}
          />
        )}
      </AnimatePresence>
    </>
  );
}
