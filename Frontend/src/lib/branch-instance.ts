import {
  publicBranchToBranch,
  resolvePublicBranches,
  staticBranchesAsPublic,
} from "@/lib/api/branches-public";
import { normalizePublicBasePath } from "@/lib/base-path";
import type { Branch, PublicBranch } from "@/types";

function slugSet(branches: PublicBranch[]): Set<string> {
  return new Set(branches.map((b) => b.slug));
}

/**
 * Which branch this deployment represents (from NEXT_PUBLIC_BASE_PATH).
 * e.g. /dordrecht → dordrecht; empty base path → maarssen (first branch).
 */
export function getInstanceBranchId(
  apiBranches?: PublicBranch[] | null,
): string {
  const list = resolvePublicBranches(apiBranches);
  const slugs = slugSet(list);
  const base = normalizePublicBasePath(process.env.NEXT_PUBLIC_BASE_PATH);
  if (!base) return list[0]?.slug ?? "maarssen";
  const slug = base.replace(/^\//, "").split("/")[0]?.toLowerCase() ?? "";
  if (slugs.has(slug)) return slug;
  return list[0]?.slug ?? "maarssen";
}

export function getInstancePublicBranch(
  apiBranches?: PublicBranch[] | null,
): PublicBranch {
  const list = resolvePublicBranches(apiBranches);
  const id = getInstanceBranchId(list);
  return list.find((b) => b.slug === id) ?? list[0] ?? staticBranchesAsPublic()[0]!;
}

export function getInstanceBranch(
  apiBranches?: PublicBranch[] | null,
): Branch {
  return publicBranchToBranch(getInstancePublicBranch(apiBranches));
}
