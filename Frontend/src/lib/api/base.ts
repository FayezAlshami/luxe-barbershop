function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

/**
 * The public (browser-facing) API base URL.
 * Unlike getApiBaseUrl(), this never falls back to the internal URL.
 * Used to construct URLs for static assets served via the API proxy.
 */
export function getPublicApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL ?? "").trim();
  if (raw && /^https?:\/\//i.test(raw)) return stripTrailingSlash(raw);
  return raw.startsWith("/") ? stripTrailingSlash(raw) : "/api-ingest";
}

/**
 * Convert a backend static asset path (e.g. /static/gallery/file.jpg) to a
 * browser-accessible URL through the instance-specific API proxy.
 * Absolute http(s) URLs are returned unchanged (e.g. Unsplash images).
 */
export function apiAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${getPublicApiBaseUrl()}${clean}`;
}

/**
 * Base URL for FastAPI.
 * - If `NEXT_PUBLIC_API_URL` is a full `http(s)` URL, it is used everywhere (CORS must allow the site origin).
 * - If unset or set to a path like `/api-ingest`, the browser uses that path (Next.js rewrites to the API);
 *   server-side code uses `API_INTERNAL_URL` or `http://127.0.0.1:8000` so SSR/build can reach Uvicorn directly.
 */
export function getApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL ?? "").trim();
  const internal = stripTrailingSlash(
    process.env.API_INTERNAL_URL?.trim() || "http://127.0.0.1:8000",
  );

  if (raw && /^https?:\/\//i.test(raw)) {
    return stripTrailingSlash(raw);
  }

  const pathBase = raw.startsWith("/") ? stripTrailingSlash(raw) : "/api-ingest";
  if (typeof window !== "undefined") {
    return pathBase;
  }
  return internal;
}
