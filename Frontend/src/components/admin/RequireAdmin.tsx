"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAdminToken } from "@/lib/admin/auth-storage";
import { LottieLoader } from "@/components/admin/LottieLoader";

export function RequireAdmin({
  children,
  verifyingLabel = "Loading…",
}: {
  children: React.ReactNode;
  verifyingLabel?: string;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getAdminToken()) {
      router.replace("/admin");
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808]">
        <LottieLoader size="xl" label={verifyingLabel} />
      </div>
    );
  }

  return <>{children}</>;
}
