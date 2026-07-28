import { AppointmentsPanel } from "@/components/admin/AppointmentsPanel";
import { siteText } from "@/lib/site-text";

export default function AdminAppointmentsPage() {
  return <AppointmentsPanel copy={siteText.admin.appointments} />;
}
