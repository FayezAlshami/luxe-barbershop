import type { Branch, ContactSlot, PhoneType, PublicBranch } from "@/types";

export type { PhoneType, ContactSlot };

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

export function isPublicBranch(
  branch: Branch | PublicBranch,
): branch is PublicBranch {
  return "hours_display" in branch;
}

function contactRecordFromPublic(branch: PublicBranch): BranchContactRecord {
  return {
    phone_1: branch.phone_1,
    phone_1_type: branch.phone_1_type,
    phone_2: branch.phone_2,
    phone_2_type: branch.phone_2_type,
    whatsapp_slot: branch.whatsapp_slot,
    footer_primary_slot: branch.footer_primary_slot,
  };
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

function resolveFromRecord(
  rec: BranchContactRecord,
  fallback: Branch,
): ResolvedBranchContact {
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
  if (!lines.length) return fallbackFromBranch(fallback);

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

/** Phones for a branch card (section / contact page). */
export function resolveBranchContact(
  branch: Branch | PublicBranch,
): ResolvedBranchContact {
  if (isPublicBranch(branch)) {
    return resolveFromRecord(contactRecordFromPublic(branch), {
      id: branch.slug,
      name: branch.name,
      address: branch.address,
      city: branch.city,
      phone: branch.phone_1 ?? "",
      mapUrl: branch.map_url ?? "",
      instagramUrl: "",
      facebookUrl: "",
      image: branch.hero_image_url ?? "",
      hours: branch.hours_display,
    });
  }
  return fallbackFromBranch(branch);
}

/** Footer + site-wide CTAs for this deployment's branch. */
export function resolveInstanceFooterContact(
  branch: Branch | PublicBranch,
): ResolvedBranchContact {
  return resolveBranchContact(branch);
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
  branch: Branch | PublicBranch,
): BranchContactForm {
  if (!rec || (!rec.phone_1 && !rec.phone_2)) {
    const fb = isPublicBranch(branch)
      ? branch.phone_1?.trim()
      : branch.phone?.trim();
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
