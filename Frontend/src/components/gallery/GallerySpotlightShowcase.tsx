"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  type PanInfo,
} from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { GalleryImage } from "@/types";

interface GallerySpotlightShowcaseProps {
  images: GalleryImage[];
  lightboxCloseLabel?: string;
}

const AUTO_ADVANCE_MS = 6000;
const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
const SWIPE_THRESHOLD = 48;

function shouldUseNextImageOptimizer(src: string): boolean {
  return (
    src.includes("images.unsplash.com") || src.includes("plus.unsplash.com")
  );
}

function highResSrc(src: string): string {
  if (src.includes("images.unsplash.com")) {
    return src.replace("w=600", "w=1400").replace("w=800", "w=1400");
  }
  return src;
}

function GoldCorners({ active }: { active: boolean }) {
  const corner =
    "absolute w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 transition-all duration-700 ease-out pointer-events-none";
  const tone = active ? "border-gold/75" : "border-gold/20";

  return (
    <>
      <span className={`${corner} ${tone} top-2.5 left-2.5 sm:top-4 sm:left-4 md:top-5 md:left-5 border-t border-l sm:border-t-2 sm:border-l-2`} />
      <span className={`${corner} ${tone} top-2.5 right-2.5 sm:top-4 sm:right-4 md:top-5 md:right-5 border-t border-r sm:border-t-2 sm:border-r-2`} />
      <span className={`${corner} ${tone} bottom-2.5 left-2.5 sm:bottom-4 sm:left-4 md:bottom-5 md:left-5 border-b border-l sm:border-b-2 sm:border-l-2`} />
      <span className={`${corner} ${tone} bottom-2.5 right-2.5 sm:bottom-4 sm:right-4 md:bottom-5 md:right-5 border-b border-r sm:border-b-2 sm:border-r-2`} />
    </>
  );
}

function NavButton({
  direction,
  onClick,
  className = "",
}: {
  direction: "prev" | "next";
  onClick: (e: React.MouseEvent) => void;
  className?: string;
}) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pointer-events-auto flex items-center justify-center rounded-full border border-white/10 bg-primary-dark/55 text-light/80 backdrop-blur-md transition-all duration-300 hover:border-gold/45 hover:bg-primary-dark/75 hover:text-gold active:scale-95 ${className}`}
      aria-label={direction === "prev" ? "Previous image" : "Next image"}
    >
      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
    </button>
  );
}

export function GallerySpotlightShowcase({
  images,
  lightboxCloseLabel = "Close",
}: GallerySpotlightShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [dragging, setDragging] = useState(false);
  const dragX = useMotionValue(0);
  const springX = useSpring(dragX, { stiffness: 320, damping: 32 });
  const count = images.length;

  const active = images[activeIndex] ?? images[0];

  const goTo = useCallback(
    (index: number, slideDirection?: 1 | -1) => {
      if (count === 0) return;
      const next = ((index % count) + count) % count;
      if (slideDirection) setDirection(slideDirection);
      else setDirection(next > activeIndex || (activeIndex === count - 1 && next === 0) ? 1 : -1);
      setActiveIndex(next);
      setProgress(0);
      dragX.set(0);
    },
    [count, activeIndex, dragX],
  );

  const goNext = useCallback(() => goTo(activeIndex + 1, 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1, -1), [activeIndex, goTo]);

  useEffect(() => {
    if (count <= 1 || paused || lightboxOpen) return;

    const tick = 40;
    const id = window.setInterval(() => {
      setProgress((p) => {
        const next = p + tick / AUTO_ADVANCE_MS;
        if (next >= 1) {
          goNext();
          return 0;
        }
        return next;
      });
    }, tick);

    return () => window.clearInterval(id);
  }, [count, paused, lightboxOpen, goNext, activeIndex]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, goNext, goPrev]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    dragX.set(0);
    if (info.offset.x <= -SWIPE_THRESHOLD) goNext();
    else if (info.offset.x >= SWIPE_THRESHOLD) goPrev();
    window.setTimeout(() => setDragging(false), 80);
  };

  const handleHeroClick = () => {
    if (dragging) return;
    setLightboxOpen(true);
  };

  if (!active) return null;

  const slideVariants = {
    enter: (d: number) => ({
      opacity: 0,
      x: d > 0 ? 28 : -28,
      scale: 1.04,
    }),
    center: {
      opacity: 1,
      x: 0,
      scale: 1,
    },
    exit: (d: number) => ({
      opacity: 0,
      x: d > 0 ? -20 : 20,
      scale: 1.02,
    }),
  };

  return (
    <>
      <div
        className="relative overscroll-none rounded-xl sm:rounded-2xl border border-white/[0.06] bg-primary-dark/40 p-3 sm:p-4 md:p-5 shadow-[0_24px_80px_rgba(0,0,0,0.35)]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div className="flex flex-col lg:grid lg:grid-cols-[1fr_200px] xl:grid-cols-[1fr_240px] gap-3 sm:gap-4 lg:gap-5">
          {/* Hero */}
          <motion.div
            className="relative min-w-0"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            <motion.button
              type="button"
              drag={count > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.12}
              onDragStart={() => setDragging(true)}
              style={{ x: springX }}
              onDragEnd={handleDragEnd}
              className="group relative block w-full touch-pan-y overflow-hidden rounded-lg sm:rounded-xl border border-white/10 bg-primary-dark aspect-[4/5] sm:aspect-[16/11] lg:aspect-[16/10] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
              onClick={handleHeroClick}
              aria-label={active.alt}
            >
              <AnimatePresence initial={false} custom={direction}>
                <motion.div
                  key={active.id}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.75, ease: EASE }}
                  className="absolute inset-0"
                >
                  <div
                    key={`kb-${active.id}-${paused}`}
                    className={`absolute inset-[-10%] ${paused ? "" : "animate-ken-burns"}`}
                  >
                    <Image
                      src={active.src}
                      alt={active.alt}
                      fill
                      priority={activeIndex === 0}
                      className={
                        active.object_fit === "contain"
                          ? "object-contain"
                          : "object-cover"
                      }
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 65vw"
                      unoptimized={!shouldUseNextImageOptimizer(active.src)}
                    />
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary-dark/90 via-primary-dark/15 to-primary-dark/25" />
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.03] mix-blend-overlay"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                }}
                aria-hidden
              />

              <GoldCorners active={paused} />

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 md:p-8">
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-gold/75 text-[10px] sm:text-xs font-medium tracking-[0.24em] uppercase mb-1.5 sm:mb-2">
                      {String(activeIndex + 1).padStart(2, "0")} /{" "}
                      {String(count).padStart(2, "0")}
                    </p>
                    <p className="text-light text-sm sm:text-base font-medium line-clamp-2 leading-snug">
                      {active.alt}
                    </p>
                  </div>
                  <span className="hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold/25 bg-primary-dark/50 px-3 py-1.5 text-[10px] tracking-wider uppercase text-gold/80 opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Expand className="w-3.5 h-3.5" />
                    View
                  </span>
                </div>
              </div>

              {/* Mobile swipe hint */}
              {count > 1 && (
                <p className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary-dark/45 px-3 py-1 text-[10px] tracking-wider uppercase text-light/45 backdrop-blur-sm sm:hidden">
                  Swipe
                </p>
              )}
            </motion.button>

            {count > 1 && (
              <div className="absolute top-1/2 -translate-y-1/2 inset-x-0 z-10 flex justify-between px-2 sm:px-3 pointer-events-none">
                <NavButton
                  direction="prev"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                  }}
                  className="h-9 w-9 sm:h-10 sm:w-10"
                />
                <NavButton
                  direction="next"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                  }}
                  className="h-9 w-9 sm:h-10 sm:w-10"
                />
              </div>
            )}

            {/* Mobile dot indicators */}
            {count > 1 && (
              <div className="mt-3 flex items-center justify-center gap-2 lg:hidden">
                {images.map((img, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => goTo(index)}
                      className="relative h-2 overflow-hidden rounded-full transition-all duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
                      style={{ width: isActive ? 28 : 8 }}
                      aria-label={`Go to image ${index + 1}`}
                      aria-current={isActive ? "true" : undefined}
                    >
                      <span
                        className={`absolute inset-0 rounded-full transition-colors duration-300 ${
                          isActive ? "bg-gold/35" : "bg-white/15"
                        }`}
                      />
                      {isActive && (
                        <motion.span
                          className="absolute inset-y-0 left-0 rounded-full bg-gold"
                          initial={false}
                          animate={{ width: `${progress * 100}%` }}
                          transition={{ duration: 0.08, ease: "linear" }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* Thumbnail rail — static grid, no scroll */}
          <motion.div
            className="relative min-h-0 min-w-0"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, delay: 0.1, ease: EASE }}
          >
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 lg:grid-cols-1 lg:gap-3">
              {images.map((image, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => goTo(index)}
                    className={`relative overflow-hidden rounded-md sm:rounded-lg border transition-all duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50
                      aspect-[4/3] lg:aspect-auto lg:h-[68px] xl:h-[76px]
                      ${
                        isActive
                          ? "border-gold/60 shadow-[0_0_20px_rgba(198,167,106,0.12)] ring-1 ring-gold/25 lg:scale-[1.02]"
                          : "border-white/8 opacity-55 hover:opacity-90 hover:border-gold/30"
                      }`}
                    aria-label={image.alt}
                    aria-current={isActive ? "true" : undefined}
                  >
                      <Image
                        src={image.src}
                        alt=""
                        fill
                        className={
                          image.object_fit === "contain"
                            ? "object-contain bg-primary-dark"
                            : "object-cover"
                        }
                        sizes="(max-width: 640px) 33vw, 120px"
                        unoptimized={!shouldUseNextImageOptimizer(image.src)}
                      />
                      <div
                        className={`absolute inset-0 transition-opacity duration-500 ${
                          isActive
                            ? "bg-gradient-to-t from-gold/15 via-transparent to-transparent opacity-100"
                            : "bg-primary-dark/20 opacity-100"
                        }`}
                      />
                      <span
                        className={`absolute bottom-1 right-1 rounded px-1 py-px text-[9px] tabular-nums transition-colors duration-300 sm:text-[10px] ${
                          isActive
                            ? "bg-gold/90 text-primary-dark font-medium"
                            : "bg-primary-dark/70 text-light/70"
                        }`}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  );
                })}
            </div>
          </motion.div>
        </div>

        {/* Desktop progress bar */}
        {count > 1 && (
          <div className="mt-4 sm:mt-5 hidden lg:block h-px w-full overflow-hidden rounded-full bg-white/8">
            <motion.div
              className="h-full origin-left bg-gradient-to-r from-transparent via-gold to-transparent"
              style={{ scaleX: progress }}
              initial={false}
              transition={{ duration: 0.08, ease: "linear" }}
            />
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-primary-dark/96 p-3 backdrop-blur-lg sm:p-8 md:p-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            onClick={() => setLightboxOpen(false)}
          >
            <motion.div
              className="relative flex max-h-[92vh] w-full max-w-5xl flex-col"
              initial={{ scale: 0.96, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 16 }}
              transition={{ duration: 0.45, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="relative overflow-hidden rounded-lg border border-gold/20 shadow-[0_0_60px_rgba(198,167,106,0.1)] sm:rounded-xl"
                style={{
                  aspectRatio: `${active.width}/${active.height}`,
                  maxHeight: "76vh",
                }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.id}
                    initial={{ opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={highResSrc(active.src)}
                      alt={active.alt}
                      fill
                      priority
                      className="object-contain bg-primary-dark"
                      sizes="100vw"
                      unoptimized={!shouldUseNextImageOptimizer(active.src)}
                    />
                  </motion.div>
                </AnimatePresence>
                <GoldCorners active />
              </div>

              <div className="mt-3 flex items-center justify-between gap-4 text-sm sm:mt-4">
                <p className="line-clamp-2 text-light/60">{active.alt}</p>
                <span className="shrink-0 tabular-nums text-gold/70">
                  {String(activeIndex + 1).padStart(2, "0")} /{" "}
                  {String(count).padStart(2, "0")}
                </span>
              </div>

              {count > 1 && (
                <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between md:-mx-12">
                  <NavButton
                    direction="prev"
                    onClick={() => goPrev()}
                    className="pointer-events-auto h-11 w-11 sm:h-12 sm:w-12"
                  />
                  <NavButton
                    direction="next"
                    onClick={() => goNext()}
                    className="pointer-events-auto h-11 w-11 sm:h-12 sm:w-12"
                  />
                </div>
              )}
            </motion.div>

            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute right-4 top-4 rounded-full border border-white/10 bg-secondary-dark/80 p-2 text-light/60 transition-colors hover:text-gold sm:right-6 sm:top-6"
              aria-label={lightboxCloseLabel}
            >
              <X className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
