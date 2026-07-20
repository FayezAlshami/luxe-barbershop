import { getApiBaseUrl, apiAssetUrl } from "@/lib/api/base";

export type PublicReview = {
  id: string;
  src: string;
  reviewer_name: string;
  sort_order: number;
  display_mode: string;
};

export async function fetchPublicReviews(): Promise<PublicReview[]> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/reviews/public`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as PublicReview[];
    return rows.map((r) => ({ ...r, src: apiAssetUrl(r.src) ?? r.src }));
  } catch {
    return [];
  }
}
