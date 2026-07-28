import { RequireAdminOnly } from "@/components/admin/RequireAdminOnly";
import { StatisticsPanel } from "@/components/admin/StatisticsPanel";
import { siteText } from "@/lib/site-text";

export default function AdminStatisticsPage() {
  return (
    <RequireAdminOnly redirectingLabel={siteText.admin.shell.verifying}>
      <StatisticsPanel copy={siteText.admin.statistics} />
    </RequireAdminOnly>
  );
}
