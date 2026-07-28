import type { GalleryImage } from "@/types";
import { getApiBaseUrl, apiAssetUrl } from "@/lib/api/base";
import { CACHE_TAGS, taggedFetchInit } from "@/lib/api/cache-tags";

type PublicGalleryDto = {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  category: string;
  object_fit: string;
};

const ALLOWED: GalleryImage["category"][] = [
  "interior",
  "haircut",
  "tools",
  "atmosphere",
];

function mapCategory(raw: string): GalleryImage["category"] {
  return ALLOWED.includes(raw as GalleryImage["category"])
    ? (raw as GalleryImage["category"])
    : "atmosphere";
}

export function mapPublicDtoToGalleryImage(dto: PublicGalleryDto): GalleryImage {
  return {
    id: dto.id,
    src: apiAssetUrl(dto.src) ?? dto.src,
    alt: dto.alt,
    width: dto.width,
    height: dto.height,
    category: mapCategory(dto.category),
    object_fit: dto.object_fit === "contain" ? "contain" : "cover",
  };
}

/** Server-side: fetch public gallery; returns [] on failure. */
export async function fetchPublicGalleryImages(): Promise<GalleryImage[]> {
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/gallery/public`,
      taggedFetchInit(CACHE_TAGS.gallery, CACHE_TAGS.home),
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as PublicGalleryDto[];
    if (!Array.isArray(rows)) return [];
    return rows.map(mapPublicDtoToGalleryImage);
  } catch {
    return [];
  }
}

/** Client-side: same endpoint, no Next cache options. */
export async function fetchPublicGalleryImagesClient(): Promise<GalleryImage[]> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/gallery/public`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as PublicGalleryDto[];
    if (!Array.isArray(rows)) return [];
    return rows.map(mapPublicDtoToGalleryImage);
  } catch {
    return [];
  }
}

/** Build 6 slots for home preview: API first, pad from static list tail. */
export function buildPreviewSix(
  api: GalleryImage[],
  staticFallback: GalleryImage[]
): GalleryImage[] {
  const fall = staticFallback.slice(0, 6);
  if (api.length === 0) return fall;
  if (api.length >= 6) return api.slice(0, 6);
  return [...api, ...fall.slice(api.length, 6)];
}
