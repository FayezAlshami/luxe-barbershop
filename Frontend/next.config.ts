import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

/** Fixes Turbopack inferring `src/app` as root when `next` is run via npx without a local install. */
const turbopackRoot = path.dirname(fileURLToPath(import.meta.url));

const envOrigins =
  process.env.ALLOWED_DEV_ORIGINS?.split(",")
    .map((s) => s.trim())
    .filter(Boolean) ?? [];

const apiInternal = (() => {
  const raw = (process.env.API_INTERNAL_URL ?? "").trim().replace(/\/$/, "");
  if (!raw) return "http://127.0.0.1:8000";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `http://${raw}`;
})();

/** Subpath hosting (e.g. https://example.com/dordrecht/nl). Set NEXT_PUBLIC_BASE_PATH=/dordrecht at build time. */
function normalizeBasePath(raw: string | undefined): string | undefined {
  const t = (raw ?? "").trim();
  if (!t) return undefined;
  const withSlash = t.startsWith("/") ? t : `/${t}`;
  const trimmed = withSlash.replace(/\/+$/, "");
  return trimmed === "" ? undefined : trimmed;
}

const basePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

const oneYear = "public, max-age=31536000, immutable";
const oneWeek = "public, max-age=604800, must-revalidate";

/** Optional: comma-separated hostnames for next/image (production API URLs under /static/...). */
const extraImageHosts =
  process.env.NEXT_PUBLIC_IMAGE_HOSTS?.split(",")
    .map((s) => s.trim())
    .filter(Boolean) ?? [];

const nextConfig: NextConfig = {
  ...(basePath ? { basePath } : {}),
  turbopack: {
    root: turbopackRoot,
  },
  /** VPS / CI: single Node process + minimal node_modules (see DEPLOYMENT.md). */
  output: "standalone", // production artifact for GitHub Actions → VPS
  allowedDevOrigins: ["*.*.*.*", ...envOrigins],
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: oneYear }],
      },
      {
        source: "/photo/:path*",
        headers: [{ key: "Cache-Control", value: oneWeek }],
      },
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: oneYear }],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api-ingest/:path*",
        destination: `${apiInternal}/:path*`,
      },
    ];
  },
  images: {
    /** Lets next/image optimize URLs that point at the FastAPI host (127.0.0.1:8000/...) in production builds. */
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      ...extraImageHosts.map((hostname) => ({
        protocol: "https" as const,
        hostname,
        pathname: "/static/**",
      })),
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
        pathname: "/static/gallery/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/static/gallery/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
        pathname: "/static/services/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/static/services/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
        pathname: "/static/reviews/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/static/reviews/**",
      },
    ],
  },
};

export default nextConfig;
