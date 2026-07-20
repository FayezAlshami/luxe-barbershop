import { redirect } from "next/navigation";
import { defaultLocale } from "@/lib/i18n/config";

/** Legacy URL without locale — send users to localized admin dashboard */
export default function AdminDashboardRedirect() {
  redirect(`/${defaultLocale}/admin/dashboard`);
}
