import { RequireAdminOnly } from "@/components/admin/RequireAdminOnly";
import { ServicesAdminPanel } from "@/components/admin/ServicesAdminPanel";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";

export default async function AdminServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const valid = locale as Locale;
  const dict = await getDictionary(valid);

  return (
    <RequireAdminOnly redirectingLabel={dict.admin.shell.verifying}>
      <ServicesAdminPanel
        copy={dict.admin.servicesAdmin}
        serviceCopy={dict.services}
        shell={dict.admin.shell}
        locale={valid}
      />
    </RequireAdminOnly>
  );
}
