import { AppointmentsPanel } from "@/components/admin/AppointmentsPanel";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";

export default async function AdminAppointmentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const valid = locale as Locale;
  const dict = await getDictionary(valid);

  return <AppointmentsPanel copy={dict.admin.appointments} />;
}
