import { Suspense } from "react";
import { siteText } from "@/lib/site-text";
import { HeroSection } from "@/components/home/HeroSection";
import { ServicesPreview } from "@/components/home/ServicesPreview";
import { GalleryPreview } from "@/components/home/GalleryPreview";
import { BranchSection } from "@/components/home/BranchSection";
import { BookingSection } from "@/components/home/BookingSection";
import { ReviewsSection } from "@/components/home/ReviewsSection";
import { SocialSection } from "@/components/home/SocialSection";
import { fetchPublicGalleryImages } from "@/lib/api/gallery-public";
import { fetchPublicReviews } from "@/lib/api/reviews-public";
import { fetchPublicServices } from "@/lib/api/services-public";
import { fetchPublicBranches, resolvePublicBranches } from "@/lib/api/branches-public";

export const revalidate = 86_400;

export default async function HomePage() {
  const [reviews, services, galleryImages, apiBranches] = await Promise.all([
      fetchPublicReviews(),
      fetchPublicServices(),
      fetchPublicGalleryImages(),
      fetchPublicBranches(),
    ]);
  const branchList = resolvePublicBranches(apiBranches);

  return (
    <>
      <HeroSection hero={siteText.hero} nav={siteText.nav} />
      <ServicesPreview
        servicesCopy={siteText.services}
        booking={siteText.booking}
        initialServices={services}
      />
      <GalleryPreview
        gallery={siteText.gallery}
        initialImages={galleryImages}
      />
      <BranchSection
        branchesCopy={siteText.branches}
        initialBranches={branchList}
      />
      <Suspense fallback={null}>
        <BookingSection
          booking={siteText.booking}
          servicesCopy={siteText.services}
          initialServices={services}
        />
      </Suspense>
      <ReviewsSection reviewsCopy={siteText.reviews} reviews={reviews} />
      <SocialSection social={siteText.social} initialBranches={branchList} />
    </>
  );
}
