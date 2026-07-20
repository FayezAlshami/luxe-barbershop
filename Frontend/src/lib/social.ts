import { branchSocialUrls, type SiteSettings } from "@/lib/api/site-settings";
import { getInstanceBranch } from "@/lib/branch-instance";
import { GLOBAL_TIKTOK_URL } from "@/lib/data/branch-social";

/** Global TikTok — shared across all branch sites */
export const GLOBAL_TIKTOK = GLOBAL_TIKTOK_URL;

/** Instagram + Facebook for this deployment's branch; TikTok stays global. */
export function getInstanceSocialLinks(
  settings?: SiteSettings | null,
): { tiktok: string; instagram: string; facebook: string } {
  const branch = getInstanceBranch();
  const social = branchSocialUrls(branch, settings ?? null);
  return {
    tiktok: GLOBAL_TIKTOK,
    instagram: social.instagramUrl,
    facebook: social.facebookUrl,
  };
}

export function instagramHandleFromUrl(url: string): string {
  const match = url.match(/instagram\.com\/([^/?#]+)/i);
  return match?.[1] ? `@${match[1]}` : "@";
}
