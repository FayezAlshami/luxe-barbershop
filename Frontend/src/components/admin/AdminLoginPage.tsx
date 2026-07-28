"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminToken } from "@/lib/admin/auth-storage";
import type { SiteText } from "@/types";

export function AdminLoginPage({
  login,
}: {
  login: SiteText["admin"]["login"];
}) {
  const router = useRouter();

  useEffect(() => {
    if (getAdminToken()) {
      router.replace("/admin/dashboard");
    }
  }, [router]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-primary-dark px-4 py-8 sm:px-6 sm:py-12">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(198,167,106,0.14),transparent_55%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_50%_100%,rgba(198,167,106,0.07),transparent_60%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[min(520px,70vw)] w-[min(520px,70vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.06] blur-[100px]"
        aria-hidden
      />

      <div className="relative z-10 w-full max-w-[440px]">
        <LoginForm login={login} />
      </div>
    </div>
  );
}
