"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getAdminToken } from "@/lib/admin/auth-storage";
import { defaultLocale } from "@/lib/i18n/config";
import { LottieLoader } from "@/components/admin/LottieLoader";

export function RequireAdmin({
  children,
  verifyingLabel = "Loading…",
}: {
  children: React.ReactNode;
  verifyingLabel?: string;
}) {
  const router = useRouter();
  const params = useParams();
  const locale =
    typeof params?.locale === "string" ? params.locale : defaultLocale;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getAdminToken()) {
      router.replace(`/${locale}/admin`);
      return;
    }
    setReady(true);
  }, [router, locale]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808]">
        <LottieLoader size="xl" label={verifyingLabel} />
      </div>
    );
  }

  return <>{children}</>;
}
