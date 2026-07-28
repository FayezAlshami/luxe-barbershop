import { AdminShell } from "@/components/admin/AdminShell";
import { fetchPublicSiteSettings } from "@/lib/api/site-settings";
import { siteText } from "@/lib/site-text";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteSettings = await fetchPublicSiteSettings();

  return (
    <AdminShell
      shell={siteText.admin.shell}
      appointments={siteText.admin.appointments}
      siteSettings={siteSettings}
      dismissLabel={siteText.common.close}
    >
      {children}
    </AdminShell>
  );
}
