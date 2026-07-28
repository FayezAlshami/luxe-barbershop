import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";
import { ReviewsManager } from "@/components/admin/ReviewsManager";

export default async function AdminReviewsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const dict = await getDictionary(locale as Locale);

  return (
    <ReviewsManager reviews={dict.admin.reviews} shell={dict.admin.shell} />
  );
}
