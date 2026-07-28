import {
  getInstanceBranch,
  getInstanceBranchId,
} from "@/lib/branch-instance";
import { GLOBAL_TIKTOK_URL } from "@/lib/data/branch-social";
import type { Branch, PublicBranch, PublicSocialAccount } from "@/types";
import { isPublicBranch } from "@/lib/branch-contact";

/** Global TikTok — shared across all branch sites */
export const GLOBAL_TIKTOK = GLOBAL_TIKTOK_URL;

export function socialUrlsFromAccounts(
  accounts: PublicSocialAccount[],
): { instagramUrl: string; facebookUrl: string; tiktokUrl: string } {
  const find = (platform: string) =>
    accounts.find(
      (a) => a.is_active && a.platform.toLowerCase() === platform.toLowerCase(),
    )?.url ?? "";

  return {
    instagramUrl: find("instagram"),
    facebookUrl: find("facebook"),
    tiktokUrl: find("tiktok"),
  };
}

export function branchSocialUrls(
  branch: Branch | PublicBranch,
): { instagramUrl: string; facebookUrl: string } {
  if (isPublicBranch(branch)) {
    const social = socialUrlsFromAccounts(branch.social_accounts);
    return {
      instagramUrl: social.instagramUrl,
      facebookUrl: social.facebookUrl,
    };
  }
  return {
    instagramUrl: branch.instagramUrl,
    facebookUrl: branch.facebookUrl,
  };
}

/** Instagram + Facebook for this deployment's branch; TikTok stays global. */
export function getInstanceSocialLinks(
  branches?: PublicBranch[] | null,
): { tiktok: string; instagram: string; facebook: string } {
  const branch = getInstanceBranch(branches);
  const social = branchSocialUrls(branch);
  const fromAccounts = isPublicBranch(branch)
    ? socialUrlsFromAccounts(branch.social_accounts)
    : { tiktokUrl: "" };
  return {
    tiktok: fromAccounts.tiktokUrl || GLOBAL_TIKTOK,
    instagram: social.instagramUrl,
    facebook: social.facebookUrl,
  };
}

export function instagramHandleFromUrl(url: string): string {
  const match = url.match(/instagram\.com\/([^/?#]+)/i);
  return match?.[1] ? `@${match[1]}` : "@";
}

export function tiktokHandleFromAccounts(
  branches?: PublicBranch[] | null,
): string {
  const branch = getInstanceBranch(branches);
  if (!isPublicBranch(branch)) return "@yasirelma";
  const account = branch.social_accounts.find(
    (a) => a.is_active && a.platform.toLowerCase() === "tiktok",
  );
  if (account?.username?.trim()) {
    const u = account.username.trim();
    return u.startsWith("@") ? u : `@${u}`;
  }
  const match = account?.url?.match(/tiktok\.com\/@([^/?#]+)/i);
  return match?.[1] ? `@${match[1]}` : "@yasirelma";
}
