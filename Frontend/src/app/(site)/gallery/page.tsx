import { getDictionary } from "@/lib/i18n/get-dictionary";

export const revalidate = 300;
import { galleryImages } from "@/lib/data/gallery";
import { fetchPublicGalleryImages } from "@/lib/api/gallery-public";
import { fetchPublicSiteSettings } from "@/lib/api/site-settings";
import { MasonryGrid } from "@/components/gallery/MasonryGrid";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import type { Locale } from "@/types";

interface GalleryPageProps {
  params: Promise<{ locale: string }>;
}

export default async function GalleryPage({ params }: GalleryPageProps) {
  const { locale } = await params;
  const [dict, apiImages, siteSettings] = await Promise.all([
    getDictionary(locale as Locale),
    fetchPublicGalleryImages(),
    fetchPublicSiteSettings(),
  ]);
  const images = apiImages.length > 0 ? apiImages : galleryImages;

  return (
    <div className="min-h-screen bg-primary-dark">
      <section className="pt-32 pb-20 border-b border-white/10 bg-secondary-dark/30">
        <div className="container-luxury text-center">
          <div className="mx-auto mb-6 w-20 h-20 relative opacity-60">
            <SiteLogoImage
              initialSettings={siteSettings}
              alt=""
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="font-heading text-5xl md:text-6xl font-bold text-light mb-4 gold-underline gold-underline-center">
            {dict.gallery.title}
          </h1>
          <p className="text-light/60 mt-6 max-w-2xl mx-auto text-lg">
            {dict.gallery.subtitle}
          </p>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-luxury">
          <MasonryGrid images={images} />
        </div>
      </section>
    </div>
  );
}
