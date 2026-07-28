import { RequireAdminOnly } from "@/components/admin/RequireAdminOnly";
import { ServicesAdminPanel } from "@/components/admin/ServicesAdminPanel";
import { siteText } from "@/lib/site-text";

export default function AdminServicesPage() {
  return (
    <RequireAdminOnly redirectingLabel={siteText.admin.shell.verifying}>
      <ServicesAdminPanel
        copy={siteText.admin.servicesAdmin}
        serviceCopy={siteText.services}
        shell={siteText.admin.shell}
      />
    </RequireAdminOnly>
  );
}
