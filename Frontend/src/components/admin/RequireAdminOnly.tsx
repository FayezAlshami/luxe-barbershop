"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAdminRole } from "@/lib/admin/auth-storage";

export function RequireAdminOnly({
  children,
  redirectingLabel,
}: {
  children: React.ReactNode;
  redirectingLabel: string;
}) {
  const router = useRouter();
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    const role = getAdminRole();
    if (role === "staff") {
      router.replace("/admin/dashboard/appointments");
      return;
    }
    setOk(true);
  }, [router]);

  if (ok !== true) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-light/45">
        {redirectingLabel}
      </div>
    );
  }

  return <>{children}</>;
}
