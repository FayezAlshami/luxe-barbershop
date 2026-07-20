import { branches } from "@/lib/data/branches";
import { normalizePublicBasePath } from "@/lib/base-path";

const BRANCH_SLUGS = new Set(branches.map((b) => b.id));

/**
 * Which branch this deployment represents (from NEXT_PUBLIC_BASE_PATH).
 * e.g. /dordrecht → dordrecht; empty base path → maarssen (first branch).
 */
export function getInstanceBranchId(): string {
  const base = normalizePublicBasePath(process.env.NEXT_PUBLIC_BASE_PATH);
  if (!base) return branches[0]?.id ?? "maarssen";
  const slug = base.replace(/^\//, "").split("/")[0]?.toLowerCase() ?? "";
  if (BRANCH_SLUGS.has(slug)) return slug;
  return branches[0]?.id ?? "maarssen";
}

export function getInstanceBranch() {
  const id = getInstanceBranchId();
  return branches.find((b) => b.id === id) ?? branches[0];
}
