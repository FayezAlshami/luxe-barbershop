"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminToken } from "@/lib/admin/auth-storage";
import { defaultLocale } from "@/lib/i18n/config";
import type { Dictionary } from "@/types";

export function AdminLoginPage({
  login,
}: {
  login: Dictionary["admin"]["login"];
}) {
  const params = useParams();
  const router = useRouter();
  const locale =
    typeof params?.locale === "string" ? params.locale : defaultLocale;

  useEffect(() => {
    if (getAdminToken()) {
      router.replace(`/${locale}/admin/dashboard`);
    }
  }, [locale, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-primary-dark px-4 py-10">
      <LoginForm login={login} />
    </div>
  );
}
