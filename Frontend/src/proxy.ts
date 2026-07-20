import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { locales, defaultLocale } from "@/lib/i18n/config";
import type { Locale } from "@/types";

function normalizeBasePath(raw: string | undefined): string {
  const t = (raw ?? "").trim();
  if (!t) return "";
  return (t.startsWith("/") ? t : `/${t}`).replace(/\/+$/, "") || "";
}

const basePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

function getLocale(request: NextRequest): Locale {
  const acceptLanguage = request.headers.get("accept-language") || "";
  const preferred = acceptLanguage
    .split(",")
    .map((lang) => lang.split(";")[0].trim().toLowerCase().slice(0, 2));

  for (const lang of preferred) {
    if (locales.includes(lang as Locale)) {
      return lang as Locale;
    }
  }
  return defaultLocale;
}

/**
 * Path inside the app (without basePath prefix). When no basePath, equals pathname.
 */
function internalPathname(request: NextRequest): string {
  const pathname = request.nextUrl.pathname;
  if (!basePath) return pathname;
  if (!pathname.startsWith(basePath)) return pathname;
  const rest = pathname.slice(basePath.length);
  return rest === "" ? "/" : rest.startsWith("/") ? rest : `/${rest}`;
}

export function proxy(request: NextRequest) {
  const internal = internalPathname(request);

  if (internal === "/api-ingest" || internal.startsWith("/api-ingest/")) {
    return NextResponse.next();
  }

  // `/dordrecht` is a branch URL, not a locale — only when app is at site root (no basePath)
  if (
    !basePath &&
    (internal === "/dordrecht" || internal === "/dordrecht/")
  ) {
    return NextResponse.redirect(new URL("/nl", request.url));
  }

  const pathnameHasLocale = locales.some(
    (locale) =>
      internal === `/${locale}` ||
      internal === `/${locale}/` ||
      internal.startsWith(`/${locale}/`)
  );

  if (pathnameHasLocale) return NextResponse.next();

  const locale = getLocale(request);
  const suffix = internal === "/" ? "" : internal;
  const targetPath = basePath
    ? `${basePath}/${locale}${suffix}`
    : `/${locale}${suffix}`;
  return NextResponse.redirect(new URL(targetPath, request.url));
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|_next/data|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
