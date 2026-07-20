import { RequireAdminOnly } from "@/components/admin/RequireAdminOnly";
import { StatisticsPanel } from "@/components/admin/StatisticsPanel";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";

export default async function AdminStatisticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const valid = locale as Locale;
  const dict = await getDictionary(valid);

  return (
    <RequireAdminOnly redirectingLabel={dict.admin.shell.verifying}>
      <StatisticsPanel copy={dict.admin.statistics} />
    </RequireAdminOnly>
  );
}
