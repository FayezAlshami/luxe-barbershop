import { getApiBaseUrl, apiAssetUrl } from "@/lib/api/base";
import type { Service } from "@/types";

function mapServices(data: Service[]): Service[] {
  return data.map((s) => ({
    ...s,
    image: s.image ? (apiAssetUrl(s.image) ?? s.image) : s.image,
  }));
}

async function readServicesResponse(res: Response): Promise<Service[] | null> {
  if (!res.ok) return null;
  const data = (await res.json()) as Service[];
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
  const init: RequestInit = { next: { revalidate: 300 } };
  const first = await fetchServicesOnce(init);
  if (first && first.length > 0) return first;
  await new Promise((r) => setTimeout(r, 250));
  return fetchServicesOnce(init);
}

/** Client — always fresh, used to silently sync the booking catalog. */
export async function fetchPublicServicesClient(): Promise<Service[] | null> {
  return fetchServicesOnce({ cache: "no-store" });
}
