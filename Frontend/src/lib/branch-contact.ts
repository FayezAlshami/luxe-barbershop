import type { Branch } from "@/types";
import type { SiteSettings } from "@/lib/api/site-settings";

export type PhoneType = "mobile" | "landline";
export type ContactSlot = 1 | 2;

export type BranchContactRecord = {
  phone_1: string | null;
  phone_1_type: PhoneType | null;
  phone_2: string | null;
  phone_2_type: PhoneType | null;
  whatsapp_slot: ContactSlot | null;
  footer_primary_slot: ContactSlot | null;
};

export type BranchPhoneLine = {
  slot: ContactSlot;
  number: string;
  type: PhoneType;
};

export type ResolvedBranchContact = {
  lines: BranchPhoneLine[];
  whatsappNumber: string | null;
  footerTelNumber: string | null;
};

function parseContactRecord(raw: unknown): BranchContactRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const p1 = typeof o.phone_1 === "string" && o.phone_1.trim() ? o.phone_1.trim() : null;
  const p2 = typeof o.phone_2 === "string" && o.phone_2.trim() ? o.phone_2.trim() : null;
  const t1 = o.phone_1_type === "mobile" || o.phone_1_type === "landline" ? o.phone_1_type : null;
  const t2 = o.phone_2_type === "mobile" || o.phone_2_type === "landline" ? o.phone_2_type : null;
  const ws = o.whatsapp_slot === 1 || o.whatsapp_slot === 2 ? o.whatsapp_slot : null;
  const fs =
    o.footer_primary_slot === 1 || o.footer_primary_slot === 2
      ? o.footer_primary_slot
      : null;
  if (!p1 && !p2 && !ws && !fs) return null;
  return {
    phone_1: p1,
    phone_1_type: p1 ? t1 ?? "mobile" : null,
    phone_2: p2,
    phone_2_type: p2 ? t2 ?? "landline" : null,
    whatsapp_slot: ws,
    footer_primary_slot: fs,
  };
}

export function parseBranchContactMap(
  raw: unknown,
): Record<string, BranchContactRecord> {
  const out: Record<string, BranchContactRecord> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [bid, v] of Object.entries(raw)) {
    const rec = parseContactRecord(v);
    if (rec) out[bid] = rec;
  }
  return out;
}

function slotNumber(
  rec: BranchContactRecord,
  slot: ContactSlot | null,
): string | null {
  if (slot === 1) return rec.phone_1;
  if (slot === 2) return rec.phone_2;
  return null;
}

function fallbackFromBranch(branch: Branch): ResolvedBranchContact {
  const n = branch.phone?.trim();
  if (!n) {
    return { lines: [], whatsappNumber: null, footerTelNumber: null };
  }
  return {
    lines: [{ slot: 1, number: n, type: "mobile" }],
    whatsappNumber: n,
    footerTelNumber: n,
  };
}

/** Phones for a branch card (section / contact page). */
export function resolveBranchContact(
  branch: Branch,
  settings: SiteSettings | null | undefined,
): ResolvedBranchContact {
  const rec = settings?.branch_contact?.[branch.id];
  if (!rec) return fallbackFromBranch(branch);

  const lines: BranchPhoneLine[] = [];
  if (rec.phone_1) {
    lines.push({
      slot: 1,
      number: rec.phone_1,
      type: rec.phone_1_type ?? "mobile",
    });
  }
  if (rec.phone_2) {
    lines.push({
      slot: 2,
      number: rec.phone_2,
      type: rec.phone_2_type ?? "landline",
    });
  }
  if (!lines.length) return fallbackFromBranch(branch);

  const wa =
    slotNumber(rec, rec.whatsapp_slot) ??
    lines.find((l) => l.type === "mobile")?.number ??
    lines[0]?.number ??
    null;
  const footer =
    slotNumber(rec, rec.footer_primary_slot) ??
    lines.find((l) => l.type === "landline")?.number ??
    lines.find((l) => l.type === "mobile")?.number ??
    lines[0]?.number ??
    null;

  return {
    lines,
    whatsappNumber: wa,
    footerTelNumber: footer,
  };
}

/** Footer + site-wide CTAs for this deployment's branch. */
export function resolveInstanceFooterContact(
  settings: SiteSettings | null | undefined,
  instanceBranch: Branch,
): ResolvedBranchContact {
  return resolveBranchContact(instanceBranch, settings);
}

export function phoneDigitsOnly(number: string): string {
  return number.replace(/\D/g, "");
}

export function telHref(number: string): string {
  const d = phoneDigitsOnly(number);
  return d ? `tel:+${d.replace(/^\+?/, "")}` : "tel:";
}

export function whatsappHref(number: string): string {
  const d = phoneDigitsOnly(number);
  return d ? `https://wa.me/${d.replace(/^\+/, "")}` : "https://wa.me/";
}

export function emptyContactDraft(): BranchContactForm {
  return {
    phone_1: "",
    phone_1_type: "mobile",
    phone_2: "",
    phone_2_type: "landline",
    whatsapp_slot: null,
    footer_primary_slot: null,
  };
}

export type BranchContactForm = {
  phone_1: string;
  phone_1_type: PhoneType;
  phone_2: string;
  phone_2_type: PhoneType;
  whatsapp_slot: ContactSlot | null;
  footer_primary_slot: ContactSlot | null;
};

export function contactRecordToForm(
  rec: BranchContactRecord | null | undefined,
  branch: Branch,
): BranchContactForm {
  if (!rec || (!rec.phone_1 && !rec.phone_2)) {
    const fb = branch.phone?.trim();
    if (!fb) return emptyContactDraft();
    return {
      phone_1: fb,
      phone_1_type: "mobile",
      phone_2: "",
      phone_2_type: "landline",
      whatsapp_slot: 1,
      footer_primary_slot: 1,
    };
  }
  return {
    phone_1: rec.phone_1 ?? "",
    phone_1_type: rec.phone_1_type ?? "mobile",
    phone_2: rec.phone_2 ?? "",
    phone_2_type: rec.phone_2_type ?? "landline",
    whatsapp_slot: rec.whatsapp_slot,
    footer_primary_slot: rec.footer_primary_slot,
  };
}

export function formToApiBody(form: BranchContactForm) {
  return {
    phone_1: form.phone_1.trim(),
    phone_1_type: form.phone_1_type,
    phone_2: form.phone_2.trim(),
    phone_2_type: form.phone_2_type,
    whatsapp_slot: form.whatsapp_slot,
    footer_primary_slot: form.footer_primary_slot,
  };
}
