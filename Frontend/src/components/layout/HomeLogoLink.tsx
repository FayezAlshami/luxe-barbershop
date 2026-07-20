"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { pathnameWithoutBasePath } from "@/lib/base-path";
import type { Locale } from "@/types";

function isOnLocaleHome(pathname: string | null, locale: Locale): boolean {
  if (!pathname) return false;
  const path = pathnameWithoutBasePath(pathname);
  const base = `/${locale}`;
  return path === base || path === `${base}/`;
}

type HomeLogoLinkProps = {
  locale: Locale;
  className?: string;
  children: React.ReactNode;
  /** Runs after every click (e.g. close mobile menu). */
  onAfterClick?: () => void;
};

/**
 * Brand / logo link to the locale home. When already on home, Next.js same-route
 * navigation is a no-op; we scroll to top instead (previous LUXE. tap behavior).
 */
export function HomeLogoLink({
  locale,
  className,
  children,
  onAfterClick,
}: HomeLogoLinkProps) {
  const pathname = usePathname();
  const href = `/${locale}`;

  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        if (isOnLocaleHome(pathname, locale)) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        onAfterClick?.();
      }}
    >
      {children}
    </Link>
  );
}
