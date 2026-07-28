"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { pathnameWithoutBasePath } from "@/lib/base-path";

function isOnHome(pathname: string | null): boolean {
  if (!pathname) return false;
  const path = pathnameWithoutBasePath(pathname);
  return path === "/" || path === "";
}

type HomeLogoLinkProps = {
  className?: string;
  children: React.ReactNode;
  onAfterClick?: () => void;
};

export function HomeLogoLink({
  className,
  children,
  onAfterClick,
}: HomeLogoLinkProps) {
  const pathname = usePathname();

  return (
    <Link
      href="/"
      className={className}
      onClick={(e) => {
        if (isOnHome(pathname)) {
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
