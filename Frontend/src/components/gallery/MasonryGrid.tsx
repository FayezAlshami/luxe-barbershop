"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { CinematicRevealImage } from "@/components/gallery/CinematicRevealImage";
import type { GalleryImage } from "@/types";

interface MasonryGridProps {
  images: GalleryImage[];
}

export function MasonryGrid({ images }: MasonryGridProps) {
  const [lightboxImage, setLightboxImage] = useState<GalleryImage | null>(null);

  return (
    <>
      {/* Cinematic Masonry */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
        {images.map((image, index) => (
          <div
            key={image.id}
            className="break-inside-avoid mb-4"
            style={{ aspectRatio: `${image.width}/${image.height}` }}
          >
            <CinematicRevealImage
              src={image.src}
              alt={image.alt}
              index={index}
              priority={index < 2}
              revealDirection={index % 2 === 0 ? "bottom" : "right"}
              onClick={() => setLightboxImage(image)}
              objectFit={image.object_fit}
            />
          </div>
        ))}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            className="fixed inset-0 z-50 bg-primary-dark/95 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
          >
            <motion.div
              className="relative max-w-4xl max-h-full w-full"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{
                duration: 0.5,
                ease: [0.22, 1, 0.36, 1],
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="relative border border-gold/20"
                style={{
                  aspectRatio: `${lightboxImage.width}/${lightboxImage.height}`,
                  maxHeight: "85vh",
                }}
              >
                <Image
                  src={
                    lightboxImage.src.includes("images.unsplash.com")
                      ? lightboxImage.src
                          .replace("w=600", "w=1200")
                          .replace("w=800", "w=1200")
                      : lightboxImage.src
                  }
                  alt={lightboxImage.alt}
                  fill
                  priority
                  className="object-contain"
                  sizes="100vw"
                  unoptimized={
                    !lightboxImage.src.includes("images.unsplash.com") &&
                    !lightboxImage.src.includes("plus.unsplash.com")
                  }
                />
              </div>
              <p className="text-light/50 text-sm mt-3 text-center">
                {lightboxImage.alt}
              </p>
            </motion.div>

            <button
              onClick={() => setLightboxImage(null)}
              className="absolute top-6 right-6 text-light/60 hover:text-gold transition-colors duration-200 bg-secondary-dark/80 rounded-full p-2"
              aria-label="Close lightbox"
            >
              <X className="w-6 h-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
