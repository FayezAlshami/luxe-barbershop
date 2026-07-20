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
import { CinematicRevealImage } from "@/components/gallery/CinematicRevealImage";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import type { Locale, Dictionary, GalleryImage } from "@/types";

interface GalleryPreviewProps {
  locale: Locale;
  dict: Dictionary;
  /** From SSR — skips client fetch when defined. */
  initialImages?: GalleryImage[];
}

const directions: ("bottom" | "right")[] = [
  "bottom",
  "right",
  "bottom",
  "right",
  "bottom",
  "right",
];

export function GalleryPreview({
  locale,
  dict,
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
        <div className="text-center mb-16">
          <motion.div
            className="mx-auto mb-6 w-16 h-16 relative"
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 0.55, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          >
            <SiteLogoImage
              alt=""
              className="h-full w-full object-contain"
            />
          </motion.div>

          <motion.h2
            className="font-heading text-4xl md:text-5xl font-bold text-light gold-underline gold-underline-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {dict.gallery.title}
          </motion.h2>
          <motion.p
            className="text-light/60 mt-6 max-w-xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {dict.gallery.subtitle}
          </motion.p>
        </div>

        {/* Editorial Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 md:auto-rows-[280px] lg:auto-rows-[320px] gap-3 md:gap-4">
          <div className="aspect-[4/3] sm:aspect-[3/2] md:aspect-auto md:col-start-1 md:col-end-8 md:row-start-1 md:row-end-2">
            <CinematicRevealImage
              src={preview[0].src}
              alt={preview[0].alt}
              index={0}
              priority
              revealDirection={directions[0]}
              objectFit={preview[0].object_fit}
            />
          </div>

          <div className="aspect-[3/4] sm:aspect-[4/5] md:aspect-auto md:col-start-8 md:col-end-13 md:row-start-1 md:row-end-3">
            <CinematicRevealImage
              src={preview[1].src}
              alt={preview[1].alt}
              index={1}
              priority
              revealDirection={directions[1]}
              objectFit={preview[1].object_fit}
            />
          </div>

          <div className="aspect-square md:aspect-auto md:col-start-1 md:col-end-4 md:row-start-2 md:row-end-3">
            <CinematicRevealImage
              src={preview[2].src}
              alt={preview[2].alt}
              index={2}
              revealDirection={directions[2]}
              objectFit={preview[2].object_fit}
            />
          </div>

          <div className="aspect-[4/3] md:aspect-auto md:col-start-4 md:col-end-8 md:row-start-2 md:row-end-3">
            <CinematicRevealImage
              src={preview[3].src}
              alt={preview[3].alt}
              index={3}
              revealDirection={directions[3]}
              objectFit={preview[3].object_fit}
            />
          </div>

          <div className="aspect-[16/9] sm:aspect-[3/2] md:aspect-auto md:col-start-1 md:col-end-7 md:row-start-3 md:row-end-4">
            <CinematicRevealImage
              src={preview[4].src}
              alt={preview[4].alt}
              index={4}
              revealDirection={directions[4]}
              objectFit={preview[4].object_fit}
            />
          </div>

          <div className="aspect-[4/3] md:aspect-auto md:col-start-7 md:col-end-13 md:row-start-3 md:row-end-4">
            <CinematicRevealImage
              src={preview[5].src}
              alt={preview[5].alt}
              index={5}
              revealDirection={directions[5]}
              objectFit={preview[5].object_fit}
            />
          </div>
        </div>

        {/* View All */}
        <motion.div
          className="text-center mt-12"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Link
            href={`/${locale}/gallery`}
            className="inline-flex items-center gap-2 text-gold hover:text-gold-light text-sm font-medium tracking-wider uppercase transition-colors duration-200 group"
          >
            {dict.gallery.viewAll}
            <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
