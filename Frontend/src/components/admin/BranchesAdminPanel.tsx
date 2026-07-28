/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, Clock, Trash2 } from "lucide-react";
import {
  createAdminBranch,
  deleteAdminBranch,
  deleteAdminBranchHeroImage,
  fetchAdminBranches,
  patchAdminBranch,
  updateAdminBranchHours,
  uploadAdminBranchHeroImage,
  type AdminBranch,
} from "@/lib/api/admin-branches";
import {
  BRANCHES_UPDATED_EVENT,
  operatingHourDayLabel,
} from "@/lib/api/branches-public";
import {
  contactRecordToForm,
  emptyContactDraft,
  formToApiBody,
  type BranchContactForm,
  type ContactSlot,
} from "@/lib/branch-contact";
import {
  normalizeWeeklyHours,
  weeklyHoursToPayload,
} from "@/lib/branch-hours";
import { ImageFileDropZone } from "@/components/admin/ImageFileDropZone";
import type { OperatingHourDay, SiteText } from "@/types";

type ContactCopy = SiteText["admin"]["branchContact"];
type HoursCopy = SiteText["admin"]["branchHours"];
type ImagesCopy = SiteText["admin"]["branchSectionImages"];
type ShellCopy = SiteText["admin"]["shell"];

type BranchDraft = {
  slug: string;
  name: string;
  address: string;
  city: string;
  map_url: string;
  sort_order: string;
  is_active: boolean;
  contact: BranchContactForm;
  hours: OperatingHourDay[];
};

function branchToDraft(branch: AdminBranch): BranchDraft {
  return {
    slug: branch.slug,
    name: branch.name,
    address: branch.address,
    city: branch.city,
    map_url: branch.map_url ?? "",
    sort_order: String(branch.sort_order),
    is_active: branch.is_active,
    contact: contactRecordToForm(
      {
        phone_1: branch.phone_1,
        phone_1_type: branch.phone_1_type,
        phone_2: branch.phone_2,
        phone_2_type: branch.phone_2_type,
        whatsapp_slot: branch.whatsapp_slot,
        footer_primary_slot: branch.footer_primary_slot,
      },
      branch,
    ),
    hours: normalizeWeeklyHours(branch.operating_hours),
  };
}

function emptyNewDraft(): BranchDraft {
  return {
    slug: "",
    name: "",
    address: "",
    city: "",
    map_url: "",
    sort_order: "0",
    is_active: true,
    contact: emptyContactDraft(),
    hours: normalizeWeeklyHours([]),
  };
}

function slotOptions(form: BranchContactForm, contact: ContactCopy) {
  const opts: { value: string; label: string }[] = [
    { value: "", label: contact.slotNone },
  ];
  if (form.phone_1.trim()) {
    opts.push({
      value: "1",
      label: `${contact.slotPhone1} (${form.phone_1_type === "mobile" ? contact.typeMobile : contact.typeLandline})`,
    });
  }
  if (form.phone_2.trim()) {
    opts.push({
      value: "2",
      label: `${contact.slotPhone2} (${form.phone_2_type === "mobile" ? contact.typeMobile : contact.typeLandline})`,
    });
  }
  return opts;
}

export function BranchesAdminPanel({
  contactCopy,
  hoursCopy,
  imagesCopy,
  shell,
}: {
  contactCopy: ContactCopy;
  hoursCopy: HoursCopy;
  imagesCopy: ImagesCopy;
  shell: ShellCopy;
}) {
  const [rows, setRows] = useState<AdminBranch[]>([]);
  const [drafts, setDrafts] = useState<Record<string, BranchDraft>>({});
  const [newDraft, setNewDraft] = useState<BranchDraft>(emptyNewDraft);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [heroFiles, setHeroFiles] = useState<Record<string, File | null>>({});
  const [message, setMessage] = useState<
    { kind: "success" | "error"; text: string } | null
  >(null);

  const syncDrafts = useCallback((list: AdminBranch[]) => {
    const next: Record<string, BranchDraft> = {};
    for (const b of list) next[b.uuid] = branchToDraft(b);
    setDrafts(next);
  }, []);

  const publish = useCallback((list: AdminBranch[]) => {
    setRows(list);
    syncDrafts(list);
    window.dispatchEvent(new CustomEvent(BRANCHES_UPDATED_EVENT, { detail: list }));
  }, [syncDrafts]);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminBranches();
    setLoading(false);
    if (!data) {
      setMessage({ kind: "error", text: contactCopy.loadFailed });
      return;
    }
    publish(data);
  }, [contactCopy.loadFailed, publish]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveBranch(uuid: string) {
    const draft = drafts[uuid];
    if (!draft) return;
    setSavingId(uuid);
    setMessage(null);
    const body = {
      slug: draft.slug.trim(),
      name: draft.name.trim(),
      address: draft.address.trim(),
      city: draft.city.trim(),
      map_url: draft.map_url.trim() || null,
      sort_order: Number(draft.sort_order) || 0,
      is_active: draft.is_active,
      ...formToApiBody(draft.contact),
    };
    const result = await patchAdminBranch(uuid, body);
    if (!result.ok) {
      setSavingId(null);
      setMessage({ kind: "error", text: result.detail || contactCopy.saveFailed });
      return;
    }
    const hoursResult = await updateAdminBranchHours(
      uuid,
      weeklyHoursToPayload(draft.hours),
    );
    setSavingId(null);
    if (!hoursResult.ok) {
      setMessage({ kind: "error", text: hoursResult.detail || contactCopy.saveFailed });
      return;
    }
    const next = rows.map((b) =>
      b.uuid === uuid
        ? {
            ...result.branch,
            operating_hours: hoursResult.operating_hours,
            hours_display: hoursResult.hours_display,
          }
        : b,
    );
    publish(next);
    setMessage({ kind: "success", text: contactCopy.saveSuccess });
  }

  async function saveHero(uuid: string) {
    const file = heroFiles[uuid];
    if (!file) {
      setMessage({ kind: "error", text: imagesCopy.chooseFileFirst });
      return;
    }
    setSavingId(uuid);
    const result = await uploadAdminBranchHeroImage(uuid, file);
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || contactCopy.saveFailed });
      return;
    }
    const next = rows.map((b) => (b.uuid === uuid ? result.branch : b));
    publish(next);
    setHeroFiles((prev) => ({ ...prev, [uuid]: null }));
    setMessage({ kind: "success", text: contactCopy.saveSuccess });
  }

  async function resetHero(uuid: string) {
    if (!window.confirm(imagesCopy.resetConfirm)) return;
    setSavingId(uuid);
    const result = await deleteAdminBranchHeroImage(uuid);
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || imagesCopy.resetFailed });
      return;
    }
    const next = rows.map((b) => (b.uuid === uuid ? result.branch : b));
    publish(next);
    setMessage({ kind: "success", text: imagesCopy.resetSuccess });
  }

  async function removeBranch(uuid: string) {
    if (!window.confirm("Delete this branch? This cannot be undone.")) return;
    setSavingId(uuid);
    const result = await deleteAdminBranch(uuid);
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || contactCopy.saveFailed });
      return;
    }
    const next = rows.filter((b) => b.uuid !== uuid);
    publish(next);
    if (expandedId === uuid) setExpandedId(null);
    setMessage({ kind: "success", text: "Branch deleted." });
  }

  async function createBranch() {
    if (!newDraft.slug.trim() || !newDraft.name.trim()) {
      setMessage({ kind: "error", text: "Slug and name are required." });
      return;
    }
    setSavingId("new");
    const result = await createAdminBranch({
      slug: newDraft.slug.trim(),
      name: newDraft.name.trim(),
      address: newDraft.address.trim(),
      city: newDraft.city.trim(),
      map_url: newDraft.map_url.trim() || undefined,
      sort_order: Number(newDraft.sort_order) || 0,
      is_active: newDraft.is_active,
      ...formToApiBody(newDraft.contact),
    });
    setSavingId(null);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.detail || contactCopy.saveFailed });
      return;
    }
    const hoursResult = await updateAdminBranchHours(
      result.branch.uuid,
      weeklyHoursToPayload(newDraft.hours),
    );
    if (!hoursResult.ok) {
      setMessage({ kind: "error", text: hoursResult.detail || contactCopy.saveFailed });
      return;
    }
    const branch = {
      ...result.branch,
      operating_hours: hoursResult.operating_hours,
      hours_display: hoursResult.hours_display,
    };
    publish([...rows, branch]);
    setNewDraft(emptyNewDraft());
    setExpandedId(branch.uuid);
    setMessage({ kind: "success", text: contactCopy.saveSuccess });
  }

  if (loading) {
    return (
      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8">
        <p className="text-sm text-light/50">{hoursCopy.loading}</p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8">
      <div className="mb-6 flex items-start gap-3">
        <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} />
        <div>
          <h2 className="font-heading text-xl font-bold text-light">Branches</h2>
          <p className="mt-1 max-w-2xl text-sm text-light/55">
            Manage branch locations, contact numbers, weekly hours, and hero images.
          </p>
        </div>
      </div>

      {message ? (
        <p
          className={`mb-6 text-sm ${message.kind === "success" ? "text-emerald-400/90" : "text-red-400/90"}`}
          role="status"
        >
          {message.text}
        </p>
      ) : null}

      <div className="mb-8 rounded border border-gold/20 bg-primary-dark/40 p-4">
        <h3 className="font-heading text-sm font-semibold text-gold">Add branch</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <input
            value={newDraft.slug}
            onChange={(e) => setNewDraft((d) => ({ ...d, slug: e.target.value }))}
            placeholder="slug (e.g. maarssen)"
            className="border border-white/10 bg-black/30 px-3 py-2 text-xs text-light"
          />
          <input
            value={newDraft.name}
            onChange={(e) => setNewDraft((d) => ({ ...d, name: e.target.value }))}
            placeholder="Display name"
            className="border border-white/10 bg-black/30 px-3 py-2 text-xs text-light"
          />
          <input
            value={newDraft.address}
            onChange={(e) => setNewDraft((d) => ({ ...d, address: e.target.value }))}
            placeholder="Address"
            className="border border-white/10 bg-black/30 px-3 py-2 text-xs text-light"
          />
          <input
            value={newDraft.city}
            onChange={(e) => setNewDraft((d) => ({ ...d, city: e.target.value }))}
            placeholder="City"
            className="border border-white/10 bg-black/30 px-3 py-2 text-xs text-light"
          />
        </div>
        <button
          type="button"
          disabled={savingId === "new"}
          onClick={() => void createBranch()}
          className="mt-4 border border-gold/50 bg-gold/15 px-4 py-2 text-xs font-semibold text-gold hover:bg-gold/25 disabled:opacity-40"
        >
          {savingId === "new" ? contactCopy.saving : "Create branch"}
        </button>
      </div>

      <div className="space-y-4">
        {rows.map((branch) => {
          const draft = drafts[branch.uuid];
          const open = expandedId === branch.uuid;
          const heroSrc = branch.hero_image_url;
          const slotOpts = draft ? slotOptions(draft.contact, contactCopy) : [];

          return (
            <div
              key={branch.uuid}
              className="rounded border border-white/10 bg-primary-dark/50"
            >
              <button
                type="button"
                onClick={() => setExpandedId(open ? null : branch.uuid)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              >
                <div>
                  <p className="font-heading text-sm font-semibold text-gold">
                    {branch.name}
                  </p>
                  <p className="text-[10px] text-light/40">
                    {branch.slug} · {branch.uuid}
                  </p>
                </div>
                <span className="text-xs text-light/40">{open ? "−" : "+"}</span>
              </button>

              {open && draft ? (
                <div className="space-y-6 border-t border-white/10 p-4">
                  <div className="grid gap-3 md:grid-cols-2">
                    {(
                      [
                        ["slug", draft.slug],
                        ["name", draft.name],
                        ["address", draft.address],
                        ["city", draft.city],
                        ["map_url", draft.map_url],
                        ["sort_order", draft.sort_order],
                      ] as const
                    ).map(([key, value]) => (
                      <label key={key} className="block text-xs text-light/50">
                        {key}
                        <input
                          value={value}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [branch.uuid]: { ...draft, [key]: e.target.value },
                            }))
                          }
                          className="mt-1 w-full border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                        />
                      </label>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-light/60">
                    <input
                      type="checkbox"
                      checked={draft.is_active}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [branch.uuid]: { ...draft, is_active: e.target.checked },
                        }))
                      }
                      className="accent-gold"
                    />
                    Active on public site
                  </label>

                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold/70">
                      {contactCopy.title}
                    </h4>
                    <div className="grid gap-3 md:grid-cols-2">
                      <input
                        value={draft.contact.phone_1}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [branch.uuid]: {
                              ...draft,
                              contact: { ...draft.contact, phone_1: e.target.value },
                            },
                          }))
                        }
                        placeholder={contactCopy.phone1Label}
                        className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                      />
                      <input
                        value={draft.contact.phone_2}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [branch.uuid]: {
                              ...draft,
                              contact: { ...draft.contact, phone_2: e.target.value },
                            },
                          }))
                        }
                        placeholder={contactCopy.phone2Label}
                        className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                      />
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {(["whatsapp_slot", "footer_primary_slot"] as const).map((key) => (
                        <select
                          key={key}
                          value={draft.contact[key]?.toString() ?? ""}
                          onChange={(e) => {
                            const v: ContactSlot | null =
                              e.target.value === "1"
                                ? 1
                                : e.target.value === "2"
                                  ? 2
                                  : null;
                            setDrafts((prev) => ({
                              ...prev,
                              [branch.uuid]: {
                                ...draft,
                                contact: { ...draft.contact, [key]: v },
                              },
                            }));
                          }}
                          className="border border-white/10 bg-black/30 px-2 py-2 text-xs text-light"
                        >
                          {slotOpts.map((o) => (
                            <option key={`${key}-${o.value}`} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold/70">
                      <Clock className="h-3.5 w-3.5" />
                      Weekly hours
                    </h4>
                    <div className="space-y-2">
                      {draft.hours.map((day, idx) => (
                        <div
                          key={day.day_of_week}
                          className="grid grid-cols-[72px_1fr_1fr_auto] items-center gap-2 text-xs"
                        >
                          <span className="text-light/50">
                            {operatingHourDayLabel(day.day_of_week)}
                          </span>
                          <input
                            type="time"
                            disabled={day.is_closed}
                            value={day.opens_at}
                            onChange={(e) => {
                              const hours = [...draft.hours];
                              hours[idx] = { ...day, opens_at: e.target.value };
                              setDrafts((prev) => ({
                                ...prev,
                                [branch.uuid]: { ...draft, hours },
                              }));
                            }}
                            className="border border-white/10 bg-black/30 px-2 py-1 text-light disabled:opacity-40"
                          />
                          <input
                            type="time"
                            disabled={day.is_closed}
                            value={day.closes_at}
                            onChange={(e) => {
                              const hours = [...draft.hours];
                              hours[idx] = { ...day, closes_at: e.target.value };
                              setDrafts((prev) => ({
                                ...prev,
                                [branch.uuid]: { ...draft, hours },
                              }));
                            }}
                            className="border border-white/10 bg-black/30 px-2 py-1 text-light disabled:opacity-40"
                          />
                          <label className="flex items-center gap-1 text-light/50">
                            <input
                              type="checkbox"
                              checked={day.is_closed}
                              onChange={(e) => {
                                const hours = [...draft.hours];
                                hours[idx] = { ...day, is_closed: e.target.checked };
                                setDrafts((prev) => ({
                                  ...prev,
                                  [branch.uuid]: { ...draft, hours },
                                }));
                              }}
                              className="accent-gold"
                            />
                            Closed
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold/70">
                      {imagesCopy.title}
                    </h4>
                    {heroSrc ? (
                      <img
                        src={heroSrc}
                        alt=""
                        className="mb-3 aspect-[3/2] w-full max-w-sm rounded border border-white/10 object-cover"
                      />
                    ) : null}
                    <ImageFileDropZone
                      accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                      disabled={savingId === branch.uuid}
                      dropLabel={shell.imageDropHere}
                      onPickFile={(f) =>
                        setHeroFiles((prev) => ({ ...prev, [branch.uuid]: f }))
                      }
                      innerClassName="flex min-h-[72px] flex-col items-center justify-center gap-2 rounded border border-dashed border-white/15 bg-black/20 px-3 py-4 text-center"
                    >
                      <p className="text-[11px] text-light/50">{imagesCopy.uploadZoneHint}</p>
                    </ImageFileDropZone>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!heroFiles[branch.uuid] || savingId === branch.uuid}
                        onClick={() => void saveHero(branch.uuid)}
                        className="border border-gold/50 bg-gold/15 px-3 py-2 text-xs font-semibold text-gold disabled:opacity-40"
                      >
                        {savingId === branch.uuid ? imagesCopy.saving : imagesCopy.save}
                      </button>
                      <button
                        type="button"
                        disabled={!heroSrc || savingId === branch.uuid}
                        onClick={() => void resetHero(branch.uuid)}
                        className="border border-white/20 px-3 py-2 text-xs font-semibold text-light/60 disabled:opacity-40"
                      >
                        {imagesCopy.reset}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={savingId === branch.uuid}
                      onClick={() => void saveBranch(branch.uuid)}
                      className="border border-gold/50 bg-gold/15 px-4 py-2 text-xs font-semibold text-gold disabled:opacity-40"
                    >
                      {savingId === branch.uuid ? contactCopy.saving : contactCopy.save}
                    </button>
                    <button
                      type="button"
                      disabled={savingId === branch.uuid}
                      onClick={() => void removeBranch(branch.uuid)}
                      className="inline-flex items-center gap-1 border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-300 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
