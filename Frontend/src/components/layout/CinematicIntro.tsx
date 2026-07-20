"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import type { SiteSettings } from "@/lib/api/site-settings";

export function CinematicIntro({
  siteSettings,
}: {
  siteSettings?: SiteSettings | null;
}) {
  const [phase, setPhase] = useState<"hidden" | "logo" | "split" | "done">(
    "hidden"
  );

  useEffect(() => {
    try {
      if (sessionStorage.getItem("bm-intro")) {
        const done = window.setTimeout(() => setPhase("done"), 0);
        return () => window.clearTimeout(done);
      }
    } catch {
      /* SSR / private mode */
    }

    const start = window.setTimeout(() => setPhase("logo"), 0);
    document.body.style.overflow = "hidden";

    const t1 = setTimeout(() => setPhase("split"), 1600);
    const t2 = setTimeout(() => {
      setPhase("done");
      document.body.style.overflow = "";
      try {
        sessionStorage.setItem("bm-intro", "1");
      } catch {
        /* ignore */
      }
    }, 3100);

    return () => {
      clearTimeout(start);
      clearTimeout(t1);
      clearTimeout(t2);
      document.body.style.overflow = "";
    };
  }, []);

  if (phase === "done" || phase === "hidden") return null;

  return (
    <div className="fixed inset-0 z-[200]" aria-hidden>
      {/* Top curtain */}
      <motion.div
        className="absolute inset-x-0 top-0 h-1/2 bg-[#0a0a0a] z-10"
        animate={{ y: phase === "split" ? "-100%" : "0%" }}
        transition={{
          duration: 1.4,
          ease: [0.76, 0, 0.24, 1],
        }}
      />

      {/* Bottom curtain */}
      <motion.div
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0a0a0a] z-10"
        animate={{ y: phase === "split" ? "100%" : "0%" }}
        transition={{
          duration: 1.4,
          ease: [0.76, 0, 0.24, 1],
        }}
      />

      {/* Center logo */}
      <motion.div
        className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5"
        initial={{ opacity: 0, scale: 0.82 }}
        animate={{
          opacity: phase === "logo" ? 1 : 0,
          scale: phase === "logo" ? 1 : 1.18,
        }}
        transition={{
          opacity: { duration: phase === "split" ? 0.5 : 0.9 },
          scale: {
            duration: phase === "split" ? 0.7 : 1,
            ease: [0.22, 1, 0.36, 1],
          },
        }}
      >
        <div className="w-24 h-24 md:w-32 md:h-32 relative">
          <SiteLogoImage
            initialSettings={siteSettings}
            alt=""
            className="h-full w-full object-contain"
          />
        </div>
        <span className="text-gold/60 text-[10px] font-semibold tracking-[0.5em] uppercase">
          Barbershop
        </span>
      </motion.div>

      {/* Gold horizontal line */}
      <motion.div
        className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px z-30 bg-gold/70"
        initial={{ scaleX: 0 }}
        animate={{
          scaleX: phase === "logo" ? 0.18 : phase === "split" ? 1 : 0,
          opacity: phase === "split" ? 0 : 1,
        }}
        transition={{
          scaleX: {
            duration: phase === "split" ? 0.45 : 1.2,
            ease: [0.22, 1, 0.36, 1],
          },
          opacity: {
            duration: 0.5,
            delay: phase === "split" ? 0.35 : 0,
          },
        }}
        style={{ transformOrigin: "center" }}
      />
    </div>
  );
}
