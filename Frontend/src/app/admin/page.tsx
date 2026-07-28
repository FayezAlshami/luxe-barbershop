import { AdminLoginPage } from "@/components/admin/AdminLoginPage";
import { siteText } from "@/lib/site-text";

export default function AdminLoginRoute() {
  return <AdminLoginPage login={siteText.admin.login} />;
}
