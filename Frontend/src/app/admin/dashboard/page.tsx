import { AdminDashboardHome } from "@/components/admin/AdminDashboardHome";
import { siteText } from "@/lib/site-text";

export default function AdminDashboardPage() {
  return (
    <AdminDashboardHome
      dashboard={siteText.admin.dashboard}
      shell={{
        navOurWork: siteText.admin.shell.navOurWork,
        navAppointments: siteText.admin.shell.navAppointments,
        navServices: siteText.admin.shell.navServices,
        navSettings: siteText.admin.shell.navSettings,
        navStatistics: siteText.admin.shell.navStatistics,
        navReviews: siteText.admin.shell.navReviews,
      }}
    />
  );
}
