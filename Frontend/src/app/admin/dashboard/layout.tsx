import { AdminShell } from "@/components/admin/AdminShell";
import { fetchPublicSiteSettings } from "@/lib/api/site-settings";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";

export default async function AdminDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const valid = locale as Locale;
  const [dict, siteSettings] = await Promise.all([
    getDictionary(valid),
    fetchPublicSiteSettings(),
  ]);

  return (
    <AdminShell
      shell={dict.admin.shell}
      appointments={dict.admin.appointments}
      locale={valid}
      siteSettings={siteSettings}
      dismissLabel={dict.common.close}
    >
      {children}
    </AdminShell>
  );
}
