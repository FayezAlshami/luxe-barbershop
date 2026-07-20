import { Suspense } from "react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/types";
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
import { fetchPublicSiteSettings } from "@/lib/api/site-settings";

export const revalidate = 300;

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  const [dict, reviews, services, galleryImages, siteSettings] =
    await Promise.all([
      getDictionary(locale as Locale),
      fetchPublicReviews(),
      fetchPublicServices(),
      fetchPublicGalleryImages(),
      fetchPublicSiteSettings(),
    ]);

  return (
    <>
      <HeroSection locale={locale as Locale} dict={dict} />
      <ServicesPreview
        locale={locale as Locale}
        dict={dict}
        initialServices={services}
      />
      <GalleryPreview
        locale={locale as Locale}
        dict={dict}
        initialImages={galleryImages}
      />
      <BranchSection
        locale={locale as Locale}
        dict={dict}
        initialSettings={siteSettings}
      />
      <Suspense fallback={null}>
        <BookingSection
          locale={locale as Locale}
          dict={dict}
          initialServices={services}
        />
      </Suspense>
      <ReviewsSection dict={dict} reviews={reviews} />
      <SocialSection dict={dict} initialSettings={siteSettings} />
    </>
  );
}
