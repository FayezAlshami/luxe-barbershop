"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import type { Dictionary } from "@/types";

interface ReviewImage {
  id: string;
  src: string;
  reviewer_name: string;
  sort_order: number;
  display_mode?: string;
}

interface ReviewsSectionProps {
  dict: Dictionary;
  reviews: ReviewImage[];
}

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];
const RATING = 4.8;
const AUTO_INTERVAL = 4500;

/* ── Star SVG ─────────────────────────────────────────── */
function StarIcon({ fill = 1, className = "" }: { fill?: number; className?: string }) {
  const id = `star-clip-${Math.round(fill * 100)}`;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <clipPath id={id}>
          <rect x="0" y="0" width={24 * fill} height="24" />
        </clipPath>
      </defs>
      {/* background */}
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        fill="rgba(255,255,255,0.12)"
      />
      {/* gold fill clipped */}
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        fill="#c6a76a"
        clipPath={`url(#${id})`}
      />
    </svg>
  );
}

/* ── AnimatedStar ─────────────────────────────────────── */
function AnimatedStar({ index, inView, fill }: { index: number; inView: boolean; fill: number }) {
  return (
    <motion.div
      initial={{ scale: 0, rotate: -180, opacity: 0 }}
      animate={
        inView
          ? { scale: 1, rotate: 0, opacity: 1 }
          : { scale: 0, rotate: -180, opacity: 0 }
      }
      transition={{
        delay: 0.3 + index * 0.18,
        type: "spring",
        stiffness: 260,
        damping: 14,
      }}
    >
      <StarIcon fill={fill} className="w-8 h-8 md:w-10 md:h-10" />
    </motion.div>
  );
}

/* ── CountUp ──────────────────────────────────────────── */
function CountUp({ target, inView }: { target: number; inView: boolean }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const duration = 1200;
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      setValue(parseFloat((target * progress).toFixed(1)));
      if (progress >= 1) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [inView, target]);
  return <>{value.toFixed(1)}</>;
}

/* ── Carousel ─────────────────────────────────────────── */
function ReviewCarousel({ images }: { images: ReviewImage[] }) {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dragStartX = useRef(0);

  const count = images.length;

  const go = useCallback(
    (next: number, dir: number) => {
      setDirection(dir);
      setCurrent((next + count) % count);
    },
    [count]
  );

  const prev = useCallback(() => go(current - 1, -1), [current, go]);
  const next = useCallback(() => go(current + 1, 1), [current, go]);

  useEffect(() => {
    if (count <= 1) return;
    timerRef.current = setInterval(() => go(current + 1, 1), AUTO_INTERVAL);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [current, count, go]);

  if (count === 0) return null;

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? "60%" : "-60%",
      opacity: 0,
      scale: 0.88,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: { duration: 0.55, ease },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? "-60%" : "60%",
      opacity: 0,
      scale: 0.88,
      transition: { duration: 0.4, ease: [0.76, 0, 0.24, 1] as [number, number, number, number] },
    }),
  };

  const isLandscape = images[current].display_mode === "landscape";

  return (
    <div className="relative w-full">
      {/* Card */}
      <motion.div
        layout
        className="relative mx-auto overflow-hidden"
        style={{
          maxWidth: isLandscape ? 640 : 400,
          aspectRatio: isLandscape ? "4/3" : "9/16",
          maxHeight: "70vh",
          width: "100%",
        }}
        transition={{ layout: { type: "spring", stiffness: 320, damping: 32 } }}
      >
        {/* Glow behind card */}
        <div
          className="absolute inset-0 rounded-sm pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 50% 50%, rgba(198,167,106,0.08) 0%, transparent 70%)",
          }}
        />

        <AnimatePresence custom={direction} mode="wait">
          <motion.div
            key={current}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.15}
            onDragStart={(_, info) => { dragStartX.current = info.point.x; }}
            onDragEnd={(_, info) => {
              const delta = info.point.x - dragStartX.current;
              if (Math.abs(delta) > 50) {
                delta < 0 ? next() : prev();
              }
            }}
            style={{ cursor: "grab" }}
            whileDrag={{ cursor: "grabbing", scale: 0.97 }}
          >
            <div className="relative w-full h-full border border-gold/15 overflow-hidden bg-secondary-dark/60">
              {/* Gold top edge */}
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent z-10" />

              <Image
                src={images[current].src}
                alt={images[current].reviewer_name || "Customer review"}
                fill
                className="object-contain"
                sizes="(max-width: 768px) 95vw, 640px"
                priority={current === 0}
                unoptimized
              />

              {/* Reviewer name badge */}
              {images[current].reviewer_name && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-4 py-3 z-10">
                  <p className="text-gold text-xs font-semibold tracking-widest uppercase">
                    {images[current].reviewer_name}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Prev / Next */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous review"
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 z-20 flex h-9 w-9 items-center justify-center border border-gold/20 bg-black/60 text-gold/70 backdrop-blur-sm transition hover:border-gold/60 hover:text-gold"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next review"
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1 z-20 flex h-9 w-9 items-center justify-center border border-gold/20 bg-black/60 text-gold/70 backdrop-blur-sm transition hover:border-gold/60 hover:text-gold"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}

      {/* Dots */}
      {count > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i, i > current ? 1 : -1)}
              aria-label={`Review ${i + 1}`}
              className="transition-all duration-400"
            >
              <motion.div
                animate={{
                  width: i === current ? 24 : 6,
                  backgroundColor: i === current ? "#c6a76a" : "rgba(198,167,106,0.25)",
                }}
                className="h-1.5 rounded-full"
                transition={{ duration: 0.35, ease }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Main Section ─────────────────────────────────────── */
export function ReviewsSection({ dict, reviews }: ReviewsSectionProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  const stars = [1, 1, 1, 1, 0.8]; // 4 full + 1 partial = 4.8

  return (
    <section
      ref={ref}
      className="section-padding bg-primary-dark border-t border-gold/20 relative overflow-hidden"
    >
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(198,167,106,0.05) 0%, transparent 70%)",
        }}
      />

      <div className="container-luxury relative z-10">
        {/* Header */}
        <div className="text-center mb-12 md:mb-16">
          <motion.h2
            className="font-heading text-4xl md:text-5xl font-bold text-light gold-underline gold-underline-center"
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {dict.reviews.title}
          </motion.h2>

          <motion.p
            className="text-light/60 mt-6 max-w-xl mx-auto"
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {dict.reviews.subtitle}
          </motion.p>

          {/* ── Stars + Rating ── */}
          <div className="mt-10 flex flex-col items-center gap-4">
            {/* Stars row */}
            <div className="flex items-center gap-2">
              {stars.map((fill, i) => (
                <AnimatedStar key={i} index={i} inView={inView} fill={fill} />
              ))}
            </div>

            {/* Rating number */}
            <motion.div
              className="flex items-baseline gap-2"
              initial={{ opacity: 0, y: 12 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 1.3 }}
            >
              <span className="font-heading text-5xl font-bold text-gold leading-none">
                <CountUp target={RATING} inView={inView} />
              </span>
              <span className="text-light/40 text-lg font-medium">{dict.reviews.outOf}</span>
            </motion.div>

            {/* Google badge */}
            <motion.div
              className="flex items-center gap-2 px-4 py-1.5 border border-gold/20 bg-gold/5"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.5, delay: 1.5, ease }}
            >
              {/* Google G icon */}
              <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden>
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <span className="text-light/50 text-xs tracking-wider">{dict.reviews.basedOn}</span>
            </motion.div>
          </div>
        </div>

        {/* Carousel */}
        {reviews.length > 0 && (
          <motion.div
            className="max-w-lg mx-auto"
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.4, ease }}
          >
            <ReviewCarousel images={reviews} />
          </motion.div>
        )}
      </div>
    </section>
  );
}
