"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getAdminRole } from "@/lib/admin/auth-storage";
import { defaultLocale } from "@/lib/i18n/config";

/**
 * Redirects staff users away from admin-only sections (gallery, services catalog).
 */
export function RequireAdminOnly({
  children,
  redirectingLabel,
}: {
  children: React.ReactNode;
  redirectingLabel: string;
}) {
  const router = useRouter();
  const params = useParams();
  const locale =
    typeof params?.locale === "string" ? params.locale : defaultLocale;
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    const role = getAdminRole();
    if (role === "staff") {
      router.replace(`/${locale}/admin/dashboard/appointments`);
      return;
    }
    setOk(true);
  }, [router, locale]);

  if (ok !== true) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-light/45">
        {redirectingLabel}
      </div>
    );
  }

  return <>{children}</>;
}
