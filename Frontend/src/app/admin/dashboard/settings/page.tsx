import { RequireAdminOnly } from "@/components/admin/RequireAdminOnly";
import { BranchSectionImagesPanel } from "@/components/admin/BranchSectionImagesPanel";
import { BranchHoursPanel } from "@/components/admin/BranchHoursPanel";
import { BranchContactPanel } from "@/components/admin/BranchContactPanel";
import { BranchSocialLinksPanel } from "@/components/admin/BranchSocialLinksPanel";
import { ClosedDaysPanel } from "@/components/admin/ClosedDaysPanel";
import { StaffAccountPanel } from "@/components/admin/StaffAccountPanel";
import { SiteSettingsPanel } from "@/components/admin/SiteSettingsPanel";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const valid = locale as Locale;
  const dict = await getDictionary(valid);

  return (
    <RequireAdminOnly redirectingLabel={dict.admin.shell.verifying}>
      <div className="space-y-10">
        <SiteSettingsPanel copy={dict.admin.siteSettings} shell={dict.admin.shell} />
        <ClosedDaysPanel copy={dict.admin.closedDays} />
        <BranchSectionImagesPanel
          copy={dict.admin.branchSectionImages}
          shell={dict.admin.shell}
        />
        <BranchContactPanel copy={dict.admin.branchContact} />
        <BranchHoursPanel copy={dict.admin.branchHours} />
        <BranchSocialLinksPanel copy={dict.admin.branchSocialLinks} />
        <StaffAccountPanel copy={dict.admin.staffAccount} />
      </div>
    </RequireAdminOnly>
  );
}
