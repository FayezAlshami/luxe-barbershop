export const revalidate = 86_400;

import { galleryImages } from "@/lib/data/gallery";
import { fetchPublicGalleryImages } from "@/lib/api/gallery-public";
import { fetchPublicSiteSettings } from "@/lib/api/site-settings";
import { MasonryGrid } from "@/components/gallery/MasonryGrid";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import { siteText } from "@/lib/site-text";

export default async function GalleryPage() {
  const [apiImages, siteSettings] = await Promise.all([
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
          <h1 className="font-heading text-5xl md:text-6xl font-bold text-light mb-4">
            {siteText.gallery.title}
          </h1>
          <p className="text-light/60 mt-6 max-w-2xl mx-auto text-lg">
            {siteText.gallery.subtitle}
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
