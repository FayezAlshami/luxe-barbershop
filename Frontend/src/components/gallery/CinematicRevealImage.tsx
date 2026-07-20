"use client";

import { useRef, useState, useCallback } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";

interface CinematicRevealImageProps {
  src: string;
  alt: string;
  index?: number;
  priority?: boolean;
  onClick?: () => void;
  className?: string;
  revealDirection?: "bottom" | "right";
  sizes?: string;
  objectFit?: "cover" | "contain";
}

/** Next.js image optimizer often fails for self-hosted API URLs (e.g. 127.0.0.1:8000); Unsplash is fine. */
function shouldUseNextImageOptimizer(src: string): boolean {
  return (
    src.includes("images.unsplash.com") || src.includes("plus.unsplash.com")
  );
}

export function CinematicRevealImage({
  src,
  alt,
  index = 0,
  priority = false,
  onClick,
  className = "",
  revealDirection = "bottom",
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  objectFit = "cover",
}: CinematicRevealImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end center"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 30,
    restDelta: 0.001,
  });

  const stagger = (index % 3) * 0.04;

  // Above-the-fold cells use priority: avoid starting fully clip-hidden (large top-left slot).
  const clipValue = useTransform(
    smoothProgress,
    [stagger, 0.45 + stagger],
    priority ? [0, 0] : [100, 0]
  );
  const clipPath = useTransform(clipValue, (v) => {
    const clamped = Math.max(Math.min(v, 100), 0);
    if (revealDirection === "right") return `inset(0 ${clamped}% 0 0)`;
    return `inset(0 0 ${clamped}% 0)`;
  });

  const scale = useTransform(smoothProgress, [0, 0.5], [1.04, 1]);
  const imageY = useTransform(smoothProgress, [0, 1], ["10%", "-10%"]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      setMousePos({
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      });
    },
    []
  );

  const handleMouseEnter = useCallback(() => setHover(true), []);
  const handleMouseLeave = useCallback(() => {
    setHover(false);
    setMousePos({ x: 0.5, y: 0.5 });
  }, []);

  const parallaxX = (mousePos.x - 0.5) * -14;
  const parallaxY = (mousePos.y - 0.5) * -14;

  return (
    <motion.div
      ref={containerRef}
      className={`relative overflow-hidden cursor-pointer w-full h-full ${className}`}
      style={{ clipPath, scale }}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div className="absolute" style={{ inset: "-12%", y: imageY }}>
        <div
          className="relative h-full w-full transition-transform duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transform: hover
              ? `translate(${parallaxX}px, ${parallaxY}px) scale(1.05)`
              : "translate(0px, 0px) scale(1)",
          }}
        >
          <Image
            src={src}
            alt={alt}
            fill
            loading={priority ? undefined : "lazy"}
            priority={priority}
            className={objectFit === "contain" ? "object-contain" : "object-cover"}
            sizes={sizes}
            unoptimized={!shouldUseNextImageOptimizer(src)}
          />
        </div>
      </motion.div>

      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700 ease-out"
        style={{ opacity: hover ? 1 : 0 }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/55 via-primary-dark/10 to-transparent" />
        <div className="absolute inset-0 shadow-[inset_0_0_50px_rgba(0,0,0,0.3)]" />
      </div>

      <div
        className="absolute inset-0 pointer-events-none transition-all duration-700 ease-out border"
        style={{
          borderColor: hover ? "rgba(198, 167, 106, 0.45)" : "transparent",
          boxShadow: hover
            ? "inset 0 0 25px rgba(198, 167, 106, 0.06), 0 0 25px rgba(198, 167, 106, 0.04)"
            : "none",
        }}
      />
    </motion.div>
  );
}
