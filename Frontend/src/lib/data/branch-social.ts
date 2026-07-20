/** Canonical Instagram / Facebook URLs per branch (single source of truth). */

export type BranchSocialLinks = {
  instagram: string;
  facebook: string;
};

export const BRANCH_SOCIAL_LINKS: Record<string, BranchSocialLinks> = {
  maarssen: {
    instagram: "https://www.instagram.com/barbershopmaarssen",
    facebook: "https://www.facebook.com/share/17T9Wk4asc/",
  },
  dordrecht: {
    instagram: "https://www.instagram.com/barbershopdordrecht1",
    facebook: "https://www.facebook.com/share/176WMiLh4d/",
  },
  breukelen: {
    instagram: "https://www.instagram.com/breukelenbarbershop",
    facebook: "https://www.facebook.com/p/barbershop-breukelen-61565409326347/",
  },
};

export const GLOBAL_TIKTOK_URL = "https://www.tiktok.com/@yasirelma";

export function socialLinksForBranch(branchId: string): BranchSocialLinks {
  return (
    BRANCH_SOCIAL_LINKS[branchId] ?? BRANCH_SOCIAL_LINKS.maarssen
  );
}
