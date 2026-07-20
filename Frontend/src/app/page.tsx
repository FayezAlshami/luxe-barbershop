import { AdminLoginPage } from "@/components/admin/AdminLoginPage";
import { defaultLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/get-dictionary";

export default async function Home() {
  const dict = await getDictionary(defaultLocale);
  return <AdminLoginPage login={dict.admin.login} />;
}
