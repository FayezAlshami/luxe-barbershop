/**
 * Mirrors next.config / NEXT_PUBLIC_BASE_PATH normalization (see proxy.ts).
 */
export function normalizePublicBasePath(raw: string | undefined): string {
  const t = (raw ?? "").trim();
  if (!t) return "";
  return (t.startsWith("/") ? t : `/${t}`).replace(/\/+$/, "") || "";
}

/**
 * Path inside the app (without basePath prefix). When no basePath, equals pathname.
 */
export function pathnameWithoutBasePath(pathname: string): string {
  const basePath = normalizePublicBasePath(process.env.NEXT_PUBLIC_BASE_PATH);
  if (!basePath) return pathname;
  if (!pathname.startsWith(basePath)) return pathname;
  const rest = pathname.slice(basePath.length);
  return rest === "" ? "/" : rest.startsWith("/") ? rest : `/${rest}`;
}
