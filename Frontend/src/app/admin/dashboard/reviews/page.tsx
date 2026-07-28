import { ReviewsManager } from "@/components/admin/ReviewsManager";
import { siteText } from "@/lib/site-text";

export default function AdminReviewsPage() {
  return (
    <ReviewsManager
      reviews={siteText.admin.reviews}
      shell={siteText.admin.shell}
    />
  );
}
