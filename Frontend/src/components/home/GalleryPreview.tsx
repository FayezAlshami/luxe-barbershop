"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { galleryImages } from "@/lib/data/gallery";
import {
  buildPreviewSix,
  fetchPublicGalleryImagesClient,
} from "@/lib/api/gallery-public";
import { GallerySpotlightShowcase } from "@/components/gallery/GallerySpotlightShowcase";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import type { SiteText, GalleryImage } from "@/types";

interface GalleryPreviewProps {
  gallery: SiteText["gallery"];
  /** From SSR — skips client fetch when defined. */
  initialImages?: GalleryImage[];
}

export function GalleryPreview({
  gallery,
  initialImages,
}: GalleryPreviewProps) {
  const [preview, setPreview] = useState<GalleryImage[]>(() =>
    initialImages !== undefined
      ? buildPreviewSix(initialImages, galleryImages)
      : galleryImages.slice(0, 6),
  );

  useEffect(() => {
    if (initialImages !== undefined) return;
    let cancelled = false;
    (async () => {
      const api = await fetchPublicGalleryImagesClient();
      if (cancelled) return;
      setPreview(buildPreviewSix(api, galleryImages));
    })();
    return () => {
      cancelled = true;
    };
  }, [initialImages]);

  return (
    <section className="section-padding bg-secondary-dark/30">
      <div className="container-luxury">
        {/* Header */}
        <div className="text-center mb-12 md:mb-16">
          <motion.div
            className="mx-auto mb-6 w-16 h-16 relative"
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 0.55, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          >
            <SiteLogoImage alt="" className="h-full w-full object-contain" />
          </motion.div>

          <motion.h2
            className="font-heading text-4xl md:text-5xl font-bold text-light"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {gallery.title}
          </motion.h2>
          <motion.p
            className="text-light/60 mt-6 max-w-xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {gallery.subtitle}
          </motion.p>
        </div>

        <GallerySpotlightShowcase
          images={preview}
          lightboxCloseLabel={gallery.lightboxClose}
        />

        {/* View All */}
        <motion.div
          className="text-center mt-12"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Link
            href={`/gallery`}
            className="inline-flex items-center gap-2 text-gold hover:text-gold-light text-sm font-medium tracking-wider uppercase transition-colors duration-200 group"
          >
            {gallery.viewAll}
            <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
