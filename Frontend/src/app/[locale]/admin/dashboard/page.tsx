import { AdminDashboardHome } from "@/components/admin/AdminDashboardHome";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const valid = locale as Locale;
  const dict = await getDictionary(valid);

  return (
    <AdminDashboardHome
      dashboard={dict.admin.dashboard}
      shell={{
        navOurWork: dict.admin.shell.navOurWork,
        navAppointments: dict.admin.shell.navAppointments,
        navServices: dict.admin.shell.navServices,
        navSettings: dict.admin.shell.navSettings,
        navStatistics: dict.admin.shell.navStatistics,
        navReviews: dict.admin.shell.navReviews,
      }}
      locale={valid}
    />
  );
}
