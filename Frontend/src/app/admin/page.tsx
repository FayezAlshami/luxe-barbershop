import { AdminLoginPage } from "@/components/admin/AdminLoginPage";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";

export default async function LocaleAdminLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);
  return <AdminLoginPage login={dict.admin.login} />;
}
