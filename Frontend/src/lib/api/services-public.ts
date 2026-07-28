import { getApiBaseUrl, apiAssetUrl } from "@/lib/api/base";
import { CACHE_TAGS, taggedFetchInit } from "@/lib/api/cache-tags";
import type { Service } from "@/types";

function mapServices(
  data: (Service & { slug?: string; name?: string; description?: string })[],
): Service[] {
  return data.map((s) => ({
    ...s,
    slug: typeof s.slug === "string" ? s.slug : s.id,
    name: typeof s.name === "string" ? s.name : "",
    description: typeof s.description === "string" ? s.description : "",
    image: s.image ? (apiAssetUrl(s.image) ?? s.image) : s.image,
  }));
}

async function readServicesResponse(res: Response): Promise<Service[] | null> {
  if (!res.ok) return null;
  const data = (await res.json()) as (Service & {
    slug?: string;
    name?: string;
    description?: string;
  })[];
  if (!Array.isArray(data)) return null;
  return mapServices(data);
}

async function fetchServicesOnce(
  init: RequestInit,
): Promise<Service[] | null> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/public/services`, init);
    return readServicesResponse(res);
  } catch {
    return null;
  }
}

/** SSR / ISR — retries once on transient failure. */
export async function fetchPublicServices(): Promise<Service[] | null> {
  const init = taggedFetchInit(CACHE_TAGS.services, CACHE_TAGS.home);
  const first = await fetchServicesOnce(init);
  if (first && first.length > 0) return first;
  await new Promise((r) => setTimeout(r, 250));
  return fetchServicesOnce(init);
}

/** Client — always fresh, used to silently sync the booking catalog. */
export async function fetchPublicServicesClient(): Promise<Service[] | null> {
  return fetchServicesOnce({ cache: "no-store" });
}
