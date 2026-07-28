import { RequireAdminOnly } from "@/components/admin/RequireAdminOnly";
import { BranchesAdminPanel } from "@/components/admin/BranchesAdminPanel";
import { SocialAccountsManager } from "@/components/admin/SocialAccountsManager";
import { ClosedDaysPanel } from "@/components/admin/ClosedDaysPanel";
import { StaffAccountPanel } from "@/components/admin/StaffAccountPanel";
import { SiteSettingsPanel } from "@/components/admin/SiteSettingsPanel";
import { siteText } from "@/lib/site-text";

export default function AdminSettingsPage() {
  return (
    <RequireAdminOnly redirectingLabel={siteText.admin.shell.verifying}>
      <div className="space-y-10">
        <SiteSettingsPanel
          copy={siteText.admin.siteSettings}
          shell={siteText.admin.shell}
        />
        <ClosedDaysPanel copy={siteText.admin.closedDays} />
        <BranchesAdminPanel
          contactCopy={siteText.admin.branchContact}
          hoursCopy={siteText.admin.branchHours}
          imagesCopy={siteText.admin.branchSectionImages}
          shell={siteText.admin.shell}
        />
        <SocialAccountsManager />
        <StaffAccountPanel copy={siteText.admin.staffAccount} />
      </div>
    </RequireAdminOnly>
  );
}
