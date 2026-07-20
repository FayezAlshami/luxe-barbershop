"use client";

import Image from "next/image";
import { Pencil, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createAdminService,
  defaultNewServiceImageUrl,
  deleteAdminService,
  fetchAdminServices,
  patchAdminService,
  uploadAdminServiceImage,
  type AdminServiceRow,
} from "@/lib/api/admin-services";
import { apiAssetUrl } from "@/lib/api/base";
import { ADMIN_LAYOUT_RTL } from "@/lib/admin/layout-direction";
import { AdminToast, AdminToastViewport } from "@/components/admin/AdminToast";
import {
  AutoTranslateLocaleFields,
  emptyI18nForm,
  hasNonEmptyName,
  i18nFromRow,
  i18nToPayload,
  type I18nFormRecord,
} from "@/components/admin/ServiceLocaleFields";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ImageFileDropZone } from "@/components/admin/ImageFileDropZone";
import type { Dictionary } from "@/types";
import type { Locale } from "@/types";

type ServicesAdminPanelProps = {
  copy: Dictionary["admin"]["servicesAdmin"];
  serviceCopy: Dictionary["services"];
  shell: Dictionary["admin"]["shell"];
  locale: Locale;
};

function serviceLabel(row: AdminServiceRow, loc: Locale): string {
  const n = row.name;
  return n[loc] ?? n.en ?? row.id;
}

function categoryLabel(
  category: (typeof SERVICE_CATEGORIES)[number],
  serviceCopy: Dictionary["services"],
): string {
  return serviceCopy.categories[category];
}

function firstDescription(
  d: Record<string, string>,
  loc: Locale,
): string {
  if (d[loc]?.trim()) return d[loc].trim();
  if (d.en?.trim()) return d.en.trim();
  for (const v of Object.values(d)) {
    if (v?.trim()) return v.trim();
  }
  return "";
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SERVICE_CATEGORIES = ["haircuts", "beard", "packages"] as const;

const MAX_DISPLAY_ORDER = 1_000_000;

function parseDisplayOrderInput(
  raw: string,
): { ok: true; value: number } | { ok: false } {
  const t = raw.trim();
  if (t === "") return { ok: false };
  const n = Math.round(Number(t));
  if (!Number.isFinite(n) || n < 0 || n > MAX_DISPLAY_ORDER) {
    return { ok: false };
  }
  return { ok: true, value: n };
}

const PREVIEW_FALLBACK: Record<Locale, { name: string; description: string }> = {
  en: {
    name: "Preview name",
    description: "Short description appears here.",
  },
  ar: {
    name: "معاينة الاسم",
    description: "وصف قصير يظهر هنا.",
  },
  fr: {
    name: "Nom d’aperçu",
    description: "Une courte description s’affiche ici.",
  },
  nl: {
    name: "Voorbeeldnaam",
    description: "Hier verschijnt een korte beschrijving.",
  },
  tr: {
    name: "Önizleme adı",
    description: "Burada kısa bir açıklama görünür.",
  },
};

type EditDraft = {
  names: I18nFormRecord;
  descriptions: I18nFormRecord;
  category: (typeof SERVICE_CATEGORIES)[number];
  price: string;
  duration: string;
  sort_order: string;
  currency: string;
  is_active: boolean;
  popular: boolean;
};

function rowToEditDraft(row: AdminServiceRow): EditDraft {
  return {
    names: i18nFromRow(row.name),
    descriptions: i18nFromRow(row.description),
    category: categoryOrDefault(row),
    price: String(row.price),
    duration: String(row.duration),
    sort_order: String(row.sort_order),
    currency: row.currency,
    is_active: row.is_active,
    popular: row.popular,
  };
}

function categoryOrDefault(row: AdminServiceRow): (typeof SERVICE_CATEGORIES)[number] {
  return SERVICE_CATEGORIES.includes(row.category as (typeof SERVICE_CATEGORIES)[number])
    ? (row.category as (typeof SERVICE_CATEGORIES)[number])
    : "haircuts";
}

export function ServicesAdminPanel({
  copy,
  serviceCopy,
  shell,
  locale,
}: ServicesAdminPanelProps) {
  const rtl = ADMIN_LAYOUT_RTL;
  const [rows, setRows] = useState<AdminServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [toast, setToast] = useState<
    | { id: number; message: string; variant: "success" | "error" }
    | null
  >(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [newId, setNewId] = useState("");
  const [newCategory, setNewCategory] =
    useState<(typeof SERVICE_CATEGORIES)[number]>("haircuts");
  const [newNames, setNewNames] = useState<I18nFormRecord>(() => emptyI18nForm());
  const [newDescriptions, setNewDescriptions] = useState<I18nFormRecord>(() =>
    emptyI18nForm(),
  );
  const [newPrice, setNewPrice] = useState("35");
  const [newCurrency, setNewCurrency] = useState("€");
  const [newDuration, setNewDuration] = useState("30");
  const [newSortOrder, setNewSortOrder] = useState("");
  const [newPopular, setNewPopular] = useState(false);
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newTranslationBusy, setNewTranslationBusy] = useState(false);
  const [editTranslationBusy, setEditTranslationBusy] = useState(false);

  useEffect(() => {
    if (!newImageFile) {
      setPreviewUrl(null);
      return;
    }
    const u = URL.createObjectURL(newImageFile);
    setPreviewUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [newImageFile]);

  const nextSortOrder = useMemo(() => {
    if (!rows.length) return 0;
    return Math.max(...rows.map((r) => r.sort_order)) + 1;
  }, [rows]);

  const sortedRows = useMemo(
    () =>
      [...rows].sort(
        (a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id),
      ),
    [rows],
  );

  const load = useCallback(async () => {
    setLoadError(false);
    const data = await fetchAdminServices();
    if (data) {
      setRows(data);
    } else {
      setRows([]);
      setLoadError(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (editingId && !rows.some((r) => r.id === editingId)) {
      setEditingId(null);
      setEditDraft(null);
    }
  }, [rows, editingId]);

  function showToast(message: string, variant: "success" | "error") {
    setToast({ id: Date.now(), message, variant });
  }

  function beginEdit(row: AdminServiceRow) {
    setEditingId(row.id);
    setEditDraft(rowToEditDraft(row));
    setEditTranslationBusy(false);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditDraft(null);
    setEditTranslationBusy(false);
  }

  async function saveEdit() {
    if (!editingId || !editDraft || editTranslationBusy) return;
    if (!hasNonEmptyName(editDraft.names)) {
      showToast(copy.validationName, "error");
      return;
    }
    const price = Number(editDraft.price);
    const duration = Math.round(Number(editDraft.duration));
    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(duration) ||
      duration < 1
    ) {
      showToast(copy.saveFailed, "error");
      return;
    }
    const sortParsed = parseDisplayOrderInput(editDraft.sort_order);
    if (!sortParsed.ok) {
      showToast(copy.displayOrderInvalid, "error");
      return;
    }
    setSavingId(editingId);
    const result = await patchAdminService(editingId, {
      name: i18nToPayload(editDraft.names),
      description: i18nToPayload(editDraft.descriptions),
      category: editDraft.category,
      price,
      duration,
      currency: editDraft.currency,
      is_active: editDraft.is_active,
      popular: editDraft.popular,
      sort_order: sortParsed.value,
    });
    setSavingId(null);
    if (result.ok) {
      showToast(copy.saveSuccess, "success");
      cancelEdit();
      await load();
    } else {
      showToast(`${copy.saveFailed} ${result.detail}`, "error");
    }
  }

  async function onFile(id: string, file: File | null) {
    if (!file) return;
    setUploadingId(id);
    const up = await uploadAdminServiceImage(id, file);
    setUploadingId(null);
    if (up.ok) {
      showToast(copy.saveSuccess, "success");
      await load();
    } else {
      showToast(`${copy.saveFailed} ${up.detail}`, "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    setDeletingId(id);
    const result = await deleteAdminService(id);
    setDeletingId(null);
    if (result.ok) {
      setDeleteTargetId(null);
      if (editingId === id) cancelEdit();
      showToast(copy.deleteSuccess, "success");
      setRows((prev) => prev.filter((r) => r.id !== id));
      await load();
    } else {
      showToast(`${copy.deleteFailed} ${result.detail}`, "error");
    }
  }

  function resetNewServiceForm() {
    setNewId("");
    setNewCategory("haircuts");
    setNewNames(emptyI18nForm());
    setNewDescriptions(emptyI18nForm());
    setNewPrice("35");
    setNewCurrency("€");
    setNewDuration("30");
    setNewSortOrder("");
    setNewPopular(false);
    setNewImageFile(null);
  }

  async function submitNewService() {
    if (newTranslationBusy) return;
    const id = newId.trim().toLowerCase().replace(/\s+/g, "-");
    if (!SLUG_RE.test(id)) {
      showToast(copy.idInvalid, "error");
      return;
    }
    const price = Number(newPrice);
    const duration = Math.round(Number(newDuration));
    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(duration) ||
      duration < 1
    ) {
      showToast(copy.createFailed, "error");
      return;
    }
    if (!hasNonEmptyName(newNames)) {
      showToast(copy.validationName, "error");
      return;
    }
    let sortOrder = nextSortOrder;
    if (newSortOrder.trim() !== "") {
      const sortParsed = parseDisplayOrderInput(newSortOrder);
      if (!sortParsed.ok) {
        showToast(copy.displayOrderInvalid, "error");
        return;
      }
      sortOrder = sortParsed.value;
    }
    setCreating(true);
    const created = await createAdminService({
      id,
      category: newCategory,
      name: i18nToPayload(newNames),
      description: i18nToPayload(newDescriptions),
      price,
      currency: newCurrency,
      duration,
      image_url: defaultNewServiceImageUrl(),
      popular: newPopular,
      sort_order: sortOrder,
      is_active: true,
    });
    if (!created.ok) {
      setCreating(false);
      showToast(`${copy.createFailed} ${created.detail}`, "error");
      return;
    }
    let uploadOk = true;
    if (newImageFile) {
      const up = await uploadAdminServiceImage(created.service.id, newImageFile);
      uploadOk = up.ok;
      if (!up.ok) {
        showToast(`${copy.saveFailed} ${up.detail}`, "error");
      }
    }
    setCreating(false);
    showToast(
      uploadOk
        ? copy.createSuccess
        : `${copy.createSuccess} — ${copy.saveFailed}`,
      "success",
    );
    resetNewServiceForm();
    await load();
  }

  const previewName =
    (newNames[locale]?.trim() ||
      newNames.en?.trim() ||
      PREVIEW_FALLBACK[locale].name);
  const previewDesc =
    (newDescriptions[locale]?.trim() ||
      newDescriptions.en?.trim() ||
      PREVIEW_FALLBACK[locale].description);
  const previewImg = previewUrl ?? defaultNewServiceImageUrl();
  const previewPrice = Number(newPrice);
  const previewDuration = Math.round(Number(newDuration));

  const deleteRow = deleteTargetId
    ? rows.find((r) => r.id === deleteTargetId)
    : undefined;
  const deleteTargetLabel = deleteRow
    ? serviceLabel(deleteRow, locale)
    : (deleteTargetId ?? "");

  if (loading) {
    return <p className="text-sm text-light/45">{copy.loading}</p>;
  }

  if (loadError) {
    return <p className="text-sm text-red-400/90">{copy.loadFailed}</p>;
  }

  return (
    <div className={rtl ? "text-end" : "text-start"}>
      {toast ? (
        <AdminToastViewport>
          <AdminToast
            key={toast.id}
            message={toast.message}
            variant={toast.variant}
            onDismiss={() => setToast(null)}
          />
        </AdminToastViewport>
      ) : null}

      <Dialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
      >
        <DialogContent
          showCloseButton
          className="max-w-md border-gold/20 bg-[#121212] text-light ring-gold/15 sm:max-w-md"
        >
          <DialogHeader>
            <DialogTitle className="font-heading text-gold">
              {copy.deleteDialogTitle}
            </DialogTitle>
            <DialogDescription className="text-light/58">
              {deleteTargetLabel ? (
                <span className="block font-medium text-light/80">
                  {deleteTargetLabel}
                </span>
              ) : null}
              <span className="mt-2 block">{copy.deleteDialogBody}</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="border-t border-gold/10 bg-transparent sm:justify-end">
            <button
              type="button"
              disabled={deletingId !== null}
              onClick={() => setDeleteTargetId(null)}
              className="rounded-xl border border-white/14 px-4 py-2.5 text-xs font-semibold text-light/75 transition hover:border-gold/30"
            >
              {copy.deleteDialogCancel}
            </button>
            <button
              type="button"
              disabled={deletingId !== null}
              onClick={() => void confirmDelete()}
              className="rounded-xl border border-red-500/45 bg-red-500/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-500/18 disabled:opacity-45"
            >
              {deletingId ? copy.deleteDeleting : copy.deleteConfirmAction}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="relative border-s-4 border-gold/55 ps-6">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-light md:text-4xl">
          {copy.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-light/52">
          {copy.subtitle}
        </p>
      </div>

      <section className="mt-10 overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-[#121212] via-[#0c0c0c] to-[#080808] shadow-[0_28px_56px_rgba(0,0,0,0.4)]">
        <div className="border-b border-gold/12 bg-white/[0.02] px-5 py-4 sm:px-8 sm:py-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-lg border border-gold/25 bg-gold/8 p-2 text-gold">
              <Sparkles className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-gold md:text-xl">
                {copy.addServiceSection}
              </h2>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-light/45">
                {copy.addServiceHint}
              </p>
            </div>
          </div>
        </div>
        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-10">
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
                {copy.serviceId}
              </span>
              <input
                type="text"
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                placeholder={copy.serviceIdHint}
                autoComplete="off"
                className="w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 font-mono text-sm text-light placeholder:text-light/28 outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
                {copy.category}
              </span>
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(
                    e.target.value as (typeof SERVICE_CATEGORIES)[number],
                  )
                }
                className="w-full rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(c, serviceCopy)}
                  </option>
                ))}
              </select>
            </label>
            <AutoTranslateLocaleFields
              formKey="new-service"
              names={newNames}
              descriptions={newDescriptions}
              onNamesChange={setNewNames}
              onDescriptionsChange={setNewDescriptions}
              referenceLocale={locale}
              nameLabel={copy.nameLabel}
              descriptionLabel={copy.descriptionLabel}
              translationsHeading={copy.translationsHeading}
              sourceLanguageLabel={copy.sourceLanguageLabel}
              autoTranslating={copy.autoTranslating}
              translationsEditable={copy.translationsEditable}
              syncFromSource={copy.syncFromSource}
              lockedHint={copy.lockedHint}
              suspiciousHint={copy.suspiciousHint}
              fixAllTranslations={copy.fixAllTranslations}
              fixingAllTranslations={copy.fixingAllTranslations}
              onTranslateError={() => showToast(copy.translateFailed, "error")}
              onFixAllResult={(fixed) =>
                showToast(
                  fixed ? copy.fixAllTranslationsDone : copy.fixAllTranslationsNone,
                  "success",
                )
              }
              onBusyChange={setNewTranslationBusy}
            />
            <div className="flex flex-wrap gap-4">
              <label className="flex flex-col gap-1.5 text-xs text-light/50">
                <span>{copy.price}</span>
                <span className="inline-flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-28 rounded-lg border border-white/12 bg-[#0d0d0d] px-3 py-2 text-sm text-light outline-none focus:border-gold/40"
                  />
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-light/50">
                <span>{copy.currencyLabel}</span>
                <select
                  value={newCurrency}
                  onChange={(e) => setNewCurrency(e.target.value)}
                  className="w-24 rounded-lg border border-white/12 bg-[#0d0d0d] px-3 py-2 text-sm text-light outline-none focus:border-gold/40"
                >
                  <option value="€">€ EUR</option>
                  <option value="$">$ USD</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-light/50">
                <span>{copy.duration}</span>
                <input
                  type="number"
                  min={1}
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value)}
                  className="w-24 rounded-lg border border-white/12 bg-[#0d0d0d] px-3 py-2 text-sm text-light outline-none focus:border-gold/40"
                />
              </label>
              <label className="flex min-w-[10rem] max-w-[14rem] flex-col gap-1.5 text-xs text-light/50">
                <span>{copy.displayOrder}</span>
                <input
                  type="number"
                  min={0}
                  max={MAX_DISPLAY_ORDER}
                  step={1}
                  value={newSortOrder}
                  onChange={(e) => setNewSortOrder(e.target.value)}
                  placeholder={String(nextSortOrder)}
                  className="w-full rounded-lg border border-white/12 bg-[#0d0d0d] px-3 py-2 text-sm text-light outline-none focus:border-gold/40"
                />
                <span className="text-[10px] leading-snug text-light/35">
                  {copy.displayOrderHint}
                </span>
              </label>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-light/65">
              <input
                type="checkbox"
                checked={newPopular}
                onChange={(e) => setNewPopular(e.target.checked)}
                className="accent-gold"
              />
              {copy.popularLabel}
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
                {copy.imageOptional}
              </span>
              <ImageFileDropZone
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={creating}
                dropLabel={shell.imageDropHere}
                onPickFile={(f) => setNewImageFile(f)}
                innerClassName="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-[#0d0d0d]/80 px-4 py-4 text-center transition-colors hover:border-gold/35"
              >
                <p className="text-[10px] leading-snug text-light/45">
                  {copy.uploadZoneHint}
                </p>
                {newImageFile ? (
                  <p className="truncate text-xs font-medium text-light/70" dir="ltr">
                    {newImageFile.name}
                  </p>
                ) : null}
              </ImageFileDropZone>
            </label>
            <button
              type="button"
              disabled={creating || newTranslationBusy}
              onClick={() => void submitNewService()}
              className="mt-2 w-full rounded-xl border border-gold/50 bg-gold/[0.16] py-3 text-xs font-bold uppercase tracking-wider text-gold transition hover:bg-gold/[0.24] disabled:opacity-45 sm:w-auto sm:px-10"
            >
              {creating ? copy.creatingService : copy.createService}
            </button>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold/70">
              {copy.previewTitle}
            </p>
            <p className="mt-1 text-xs text-light/38">{copy.previewHint}</p>
            <article className="mt-5 rounded-2xl border border-gold/15 bg-gradient-to-br from-secondary-dark/35 to-primary-dark/85 p-5 shadow-[inset_0_1px_0_rgba(198,167,106,0.08)]">
              <div className="relative mb-4 h-40 w-full overflow-hidden rounded-xl border border-white/10">
                <Image
                  src={previewImg}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(max-width:1024px) 100vw, 400px"
                  unoptimized={
                    previewImg.startsWith("http://") ||
                    previewImg.startsWith("https://") ||
                    previewImg.startsWith("blob:")
                  }
                />
              </div>
              <h3 className="font-heading text-xl font-bold text-gold">
                {previewName}
              </h3>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-light/55">
                {previewDesc}
              </p>
              <div className="mt-4 flex flex-wrap items-baseline gap-2 border-t border-white/[0.06] pt-4">
                <span className="font-heading text-2xl font-bold tabular-nums text-gold">
                  {Number.isFinite(previewPrice) ? previewPrice.toFixed(2) : "—"}{" "}
                  {newCurrency}
                </span>
                <span className="text-xs text-light/40">
                  · {Number.isFinite(previewDuration) ? previewDuration : "—"}{" "}
                  {serviceCopy.minutes}
                </span>
                {newPopular ? (
                  <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gold">
                    {copy.popularLabel}
                  </span>
                ) : null}
              </div>
            </article>
          </div>
        </div>
      </section>

      <ul className="mt-10 space-y-8">
        {sortedRows.map((row) => {
          const rawImg = row.image || row.image_url;
          const img = rawImg ? (apiAssetUrl(rawImg) ?? rawImg) : null;
          const isEditing = editingId === row.id;
          const descPreview = firstDescription(row.description, locale);

          return (
            <li
              key={row.id}
              className="rounded-2xl border border-gold/15 bg-gradient-to-br from-secondary-dark/35 to-primary-dark/85 p-6 shadow-[inset_0_1px_0_rgba(198,167,106,0.08)]"
            >
              <div className="flex flex-col gap-6 md:flex-row">
                <div className="flex w-full shrink-0 flex-col gap-3 md:w-52">
                  <div className="relative h-44 w-full overflow-hidden rounded-xl border border-white/10 md:h-40 md:w-52">
                    {img ? (
                      <Image
                        src={img}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="208px"
                        unoptimized={
                          !img.includes("images.unsplash.com") &&
                          !img.includes("plus.unsplash.com")
                        }
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-light/35">
                        —
                      </div>
                    )}
                  </div>
                  {isEditing && editDraft ? (
                    <ImageFileDropZone
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingId === row.id}
                      dropLabel={shell.imageDropHere}
                      onPickFile={(f) => void onFile(row.id, f)}
                      innerClassName="cursor-pointer rounded-xl border border-white/12 px-4 py-2.5 text-center text-xs font-semibold text-light/72 transition hover:border-gold/30"
                    >
                      {uploadingId === row.id ? "…" : copy.uploadImage}
                    </ImageFileDropZone>
                  ) : null}
                </div>
                <div className="min-w-0 flex-1 space-y-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    {!isEditing ? (
                      <div className="min-w-0 space-y-2">
                        <h2 className="font-heading text-xl font-bold text-gold">
                          {serviceLabel(row, locale)}
                        </h2>
                        <p className="font-mono text-xs text-light/40">
                          {row.id}
                        </p>
                        <span className="inline-block rounded-md border border-white/10 bg-black/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-light/45">
                          {categoryLabel(categoryOrDefault(row), serviceCopy)}
                        </span>
                        {descPreview ? (
                          <p className="line-clamp-2 text-sm leading-relaxed text-light/52">
                            {descPreview}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-light/60">
                          <span className="font-medium tabular-nums text-gold/90">
                            {row.price.toFixed(2)} {row.currency}
                          </span>
                          <span className="text-light/35">·</span>
                          <span>
                            {row.duration} {serviceCopy.minutes}
                          </span>
                          <span className="text-light/35">·</span>
                          <span
                            className="rounded-md border border-white/10 bg-black/25 px-2 py-0.5 font-mono text-[10px] tabular-nums text-light/50"
                            title={copy.displayOrder}
                          >
                            #{row.sort_order}
                          </span>
                          <span className="text-light/35">·</span>
                          <span
                            className={
                              row.is_active ? "text-emerald-400/90" : "text-light/40"
                            }
                          >
                            {row.is_active ? copy.active : copy.notVisibleOnSite}
                          </span>
                          {row.popular ? (
                            <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold uppercase text-gold">
                              {copy.popularLabel}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {!isEditing ? (
                      <div className="flex shrink-0 gap-2 self-start">
                        <button
                          type="button"
                          onClick={() => beginEdit(row)}
                          className="inline-flex items-center justify-center rounded-xl border border-white/14 p-2.5 text-gold transition hover:border-gold/35 hover:bg-gold/10"
                          aria-label={copy.edit}
                          title={copy.edit}
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(row.id)}
                          className="inline-flex items-center justify-center rounded-xl border border-white/14 p-2.5 text-red-300/90 transition hover:border-red-400/40 hover:bg-red-500/10"
                          aria-label={copy.delete}
                          title={copy.delete}
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {isEditing && editDraft ? (
                    <div className="space-y-4 border-t border-white/[0.06] pt-4">
                      <p className="font-mono text-xs text-light/40">{row.id}</p>
                      <AutoTranslateLocaleFields
                        formKey={editingId ?? undefined}
                        names={editDraft.names}
                        descriptions={editDraft.descriptions}
                        onNamesChange={(n) =>
                          setEditDraft((d) => (d ? { ...d, names: n } : null))
                        }
                        onDescriptionsChange={(dsc) =>
                          setEditDraft((d) =>
                            d ? { ...d, descriptions: dsc } : null,
                          )
                        }
                        referenceLocale={locale}
                        nameLabel={copy.nameLabel}
                        descriptionLabel={copy.descriptionLabel}
                        translationsHeading={copy.translationsHeading}
                        sourceLanguageLabel={copy.sourceLanguageLabel}
                        autoTranslating={copy.autoTranslating}
                        translationsEditable={copy.translationsEditable}
                        syncFromSource={copy.syncFromSource}
                        lockedHint={copy.lockedHint}
                        suspiciousHint={copy.suspiciousHint}
                        fixAllTranslations={copy.fixAllTranslations}
                        fixingAllTranslations={copy.fixingAllTranslations}
                        onTranslateError={() =>
                          showToast(copy.translateFailed, "error")
                        }
                        onFixAllResult={(fixed) =>
                          showToast(
                            fixed
                              ? copy.fixAllTranslationsDone
                              : copy.fixAllTranslationsNone,
                            "success",
                          )
                        }
                        onBusyChange={setEditTranslationBusy}
                      />
                      <label className="block">
                        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-light/40">
                          {copy.category}
                        </span>
                        <select
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft((d) =>
                              d
                                ? {
                                    ...d,
                                    category: e.target.value as (typeof SERVICE_CATEGORIES)[number],
                                  }
                                : null,
                            )
                          }
                          className="w-full max-w-xs rounded-xl border border-white/12 bg-[#0a0a0a] px-4 py-2.5 text-sm text-light outline-none focus:border-gold/40"
                        >
                          {SERVICE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {categoryLabel(c, serviceCopy)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="flex flex-wrap gap-5">
                        <label className="flex flex-col gap-1.5 text-xs text-light/50">
                          <span>{copy.price}</span>
                          <span className="inline-flex items-center gap-2">
                            <input
                              type="number"
                              step="0.01"
                              min={0}
                              value={editDraft.price}
                              onChange={(e) =>
                                setEditDraft((d) =>
                                  d ? { ...d, price: e.target.value } : null,
                                )
                              }
                              className="w-32 rounded-lg border border-white/12 bg-[#0d0d0d] px-3 py-2 text-sm text-light outline-none focus:border-gold/40"
                            />
                            <span className="text-light/45">
                              {editDraft.currency}
                            </span>
                          </span>
                        </label>
                        <label className="flex flex-col gap-1.5 text-xs text-light/50">
                          <span>{copy.currencyLabel}</span>
                          <select
                            value={editDraft.currency}
                            onChange={(e) =>
                              setEditDraft((d) =>
                                d ? { ...d, currency: e.target.value } : null,
                              )
                            }
                            className="w-28 rounded-lg border border-white/12 bg-[#0d0d0d] px-3 py-2 text-sm text-light outline-none focus:border-gold/40"
                          >
                            <option value="€">€ EUR</option>
                            <option value="$">$ USD</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-1.5 text-xs text-light/50">
                          <span>{copy.duration}</span>
                          <input
                            type="number"
                            min={1}
                            value={editDraft.duration}
                            onChange={(e) =>
                              setEditDraft((d) =>
                                d ? { ...d, duration: e.target.value } : null,
                              )
                            }
                            className="w-28 rounded-lg border border-white/12 bg-[#0d0d0d] px-3 py-2 text-sm text-light outline-none focus:border-gold/40"
                          />
                        </label>
                        <label className="flex flex-col gap-1.5 text-xs text-light/50">
                          <span>{copy.displayOrder}</span>
                          <input
                            type="number"
                            min={0}
                            max={MAX_DISPLAY_ORDER}
                            step={1}
                            value={editDraft.sort_order}
                            onChange={(e) =>
                              setEditDraft((d) =>
                                d ? { ...d, sort_order: e.target.value } : null,
                              )
                            }
                            className="w-28 rounded-lg border border-white/12 bg-[#0d0d0d] px-3 py-2 text-sm text-light outline-none focus:border-gold/40"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-6">
                        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-light/72">
                          <input
                            type="checkbox"
                            checked={editDraft.is_active}
                            onChange={(e) =>
                              setEditDraft((d) =>
                                d
                                  ? { ...d, is_active: e.target.checked }
                                  : null,
                              )
                            }
                            className="accent-gold"
                          />
                          {copy.active}
                        </label>
                        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-light/72">
                          <input
                            type="checkbox"
                            checked={editDraft.popular}
                            onChange={(e) =>
                              setEditDraft((d) =>
                                d
                                  ? { ...d, popular: e.target.checked }
                                  : null,
                              )
                            }
                            className="accent-gold"
                          />
                          {copy.popularLabel}
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <button
                          type="button"
                          disabled={savingId === row.id || editTranslationBusy}
                          onClick={() => void saveEdit()}
                          className="rounded-xl border border-gold/45 bg-gold/[0.14] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-gold transition hover:bg-gold/25 disabled:opacity-40"
                        >
                          {savingId === row.id ? "…" : copy.save}
                        </button>
                        <button
                          type="button"
                          disabled={savingId === row.id}
                          onClick={cancelEdit}
                          className="rounded-xl border border-white/14 px-6 py-2.5 text-xs font-semibold text-light/72 transition hover:border-gold/30"
                        >
                          {copy.cancelEdit}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
