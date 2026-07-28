import { getApiBaseUrl, apiAssetUrl } from "@/lib/api/base";
import { CACHE_TAGS, taggedFetchInit } from "@/lib/api/cache-tags";
import { branches as staticBranches } from "@/lib/data/branches";
import { socialLinksForBranch } from "@/lib/data/branch-social";
import type {
  Branch,
  OperatingHourDay,
  PublicBranch,
  PublicSocialAccount,
} from "@/types";

export const BRANCHES_UPDATED_EVENT = "luxe-branches-updated";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseSocialAccount(raw: unknown): PublicSocialAccount | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.platform !== "string") return null;
  return {
    id: o.id,
    branch_id: typeof o.branch_id === "string" ? o.branch_id : null,
    platform: o.platform,
    url: typeof o.url === "string" ? o.url : "",
    username: typeof o.username === "string" ? o.username : "",
    label: typeof o.label === "string" ? o.label : "",
    sort_order: typeof o.sort_order === "number" ? o.sort_order : 0,
    is_active: o.is_active !== false,
  };
}

function parseOperatingHour(raw: unknown): OperatingHourDay | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const day = typeof o.day_of_week === "number" ? o.day_of_week : -1;
  if (day < 0 || day > 6) return null;
  return {
    day_of_week: day,
    opens_at: typeof o.opens_at === "string" ? o.opens_at : "",
    closes_at: typeof o.closes_at === "string" ? o.closes_at : "",
    is_closed: Boolean(o.is_closed),
  };
}

function defaultOperatingHours(): OperatingHourDay[] {
  return Array.from({ length: 7 }, (_, day) => ({
    day_of_week: day,
    opens_at: day === 0 ? "" : "09:00",
    closes_at: day === 0 ? "" : "19:00",
    is_closed: day === 0,
  }));
}

export function parsePublicBranch(raw: unknown): PublicBranch | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const slug =
    (typeof o.slug === "string" && o.slug.trim()) ||
    (typeof o.id === "string" && o.id.trim()) ||
    "";
  if (!slug) return null;

  const socialRaw = Array.isArray(o.social_accounts) ? o.social_accounts : [];
  const hoursRaw = Array.isArray(o.operating_hours) ? o.operating_hours : [];
  const operating_hours = hoursRaw
    .map(parseOperatingHour)
    .filter((h): h is OperatingHourDay => h !== null);
  const hero =
    typeof o.hero_image_url === "string" && o.hero_image_url.trim()
      ? o.hero_image_url.trim()
      : null;

  return {
    id: slug,
    uuid: typeof o.uuid === "string" ? o.uuid : slug,
    slug,
    name: typeof o.name === "string" ? o.name : slug,
    address: typeof o.address === "string" ? o.address : "",
    city: typeof o.city === "string" ? o.city : "",
    map_url: typeof o.map_url === "string" ? o.map_url : null,
    hero_image_url: hero ? (apiAssetUrl(hero) ?? hero) : null,
    phone_1: typeof o.phone_1 === "string" ? o.phone_1 : null,
    phone_1_type:
      o.phone_1_type === "mobile" || o.phone_1_type === "landline"
        ? o.phone_1_type
        : null,
    phone_2: typeof o.phone_2 === "string" ? o.phone_2 : null,
    phone_2_type:
      o.phone_2_type === "mobile" || o.phone_2_type === "landline"
        ? o.phone_2_type
        : null,
    whatsapp_slot:
      o.whatsapp_slot === 1 || o.whatsapp_slot === 2 ? o.whatsapp_slot : null,
    footer_primary_slot:
      o.footer_primary_slot === 1 || o.footer_primary_slot === 2
        ? o.footer_primary_slot
        : null,
    hours_display:
      typeof o.hours_display === "string" ? o.hours_display : "",
    operating_hours:
      operating_hours.length > 0 ? operating_hours : defaultOperatingHours(),
    social_accounts: socialRaw
      .map(parseSocialAccount)
      .filter((a): a is PublicSocialAccount => a !== null),
  };
}

function mapBranches(data: unknown): PublicBranch[] {
  if (!Array.isArray(data)) return [];
  return data
    .map(parsePublicBranch)
    .filter((b): b is PublicBranch => b !== null);
}

export function staticBranchesAsPublic(): PublicBranch[] {
  return staticBranches.map((b) => {
    const social = socialLinksForBranch(b.id);
    return {
      id: b.id,
      uuid: b.id,
      slug: b.id,
      name: b.name,
      address: b.address,
      city: b.city,
      map_url: b.mapUrl,
      hero_image_url: b.image.startsWith("http") ? b.image : null,
      phone_1: b.phone,
      phone_1_type: "mobile",
      phone_2: null,
      phone_2_type: null,
      whatsapp_slot: 1,
      footer_primary_slot: 1,
      hours_display: b.hours,
      operating_hours: defaultOperatingHours(),
      social_accounts: [
        {
          id: `${b.id}-instagram`,
          branch_id: b.id,
          platform: "instagram",
          url: social.instagram,
          username: "",
          label: "Instagram",
          sort_order: 0,
          is_active: true,
        },
        {
          id: `${b.id}-facebook`,
          branch_id: b.id,
          platform: "facebook",
          url: social.facebook,
          username: "",
          label: "Facebook",
          sort_order: 1,
          is_active: true,
        },
      ],
    };
  });
}

export function resolvePublicBranches(
  api: PublicBranch[] | null | undefined,
): PublicBranch[] {
  if (api && api.length > 0) return api;
  return staticBranchesAsPublic();
}

export function publicBranchToBranch(branch: PublicBranch): Branch {
  const instagram =
    branch.social_accounts.find(
      (a) => a.platform.toLowerCase() === "instagram" && a.is_active,
    )?.url ?? "";
  const facebook =
    branch.social_accounts.find(
      (a) => a.platform.toLowerCase() === "facebook" && a.is_active,
    )?.url ?? "";

  return {
    id: branch.slug,
    uuid: branch.uuid,
    slug: branch.slug,
    name: branch.name,
    address: branch.address,
    city: branch.city,
    phone: branch.phone_1 ?? "",
    mapUrl: branch.map_url ?? "",
    instagramUrl: instagram,
    facebookUrl: facebook,
    image: branch.hero_image_url ?? "",
    hours: branch.hours_display,
  };
}

export function getBranchMapEmbedSrc(branch: PublicBranch | Branch): string {
  const q = `${branch.address}, ${branch.city}, Netherlands`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed&z=17&hl=en`;
}

export function operatingHourDayLabel(day: number): string {
  return DAY_NAMES[day] ?? String(day);
}

async function readBranchesResponse(res: Response): Promise<PublicBranch[] | null> {
  if (!res.ok) return null;
  const data = await res.json();
  const mapped = mapBranches(data);
  return mapped.length > 0 ? mapped : null;
}

/** SSR / ISR — retries once on transient failure. */
export async function fetchPublicBranches(): Promise<PublicBranch[] | null> {
  const init = taggedFetchInit(CACHE_TAGS.settings, CACHE_TAGS.layout);
  try {
    const res = await fetch(`${getApiBaseUrl()}/public/branches`, init);
    const first = await readBranchesResponse(res);
    if (first && first.length > 0) return first;
    await new Promise((r) => setTimeout(r, 250));
    const retry = await fetch(`${getApiBaseUrl()}/public/branches`, init);
    return readBranchesResponse(retry);
  } catch {
    return null;
  }
}

/** Client — always fresh. */
export async function fetchPublicBranchesClient(): Promise<PublicBranch[] | null> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/public/branches`, {
      cache: "no-store",
    });
    return readBranchesResponse(res);
  } catch {
    return null;
  }
}
