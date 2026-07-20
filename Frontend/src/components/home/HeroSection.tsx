"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import type { Locale, Dictionary } from "@/types";

interface HeroSectionProps {
  locale: Locale;
  dict: Dictionary;
}

export function HeroSection({ locale, dict }: HeroSectionProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ctx: { revert: () => void } | undefined;

    const initGSAP = async () => {
      const { gsap } = await import("gsap");

      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        gsap.to(imageRef.current, {
          yPercent: 20,
          ease: "none",
          scrollTrigger: {
            trigger: imageRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        tl.fromTo(
            titleRef.current,
            { opacity: 0, y: 60, clipPath: "inset(100% 0 0 0)" },
            { opacity: 1, y: 0, clipPath: "inset(0% 0 0 0)", duration: 1.2 }
          )
          .fromTo(
            subtitleRef.current,
            { opacity: 0, y: 30 },
            { opacity: 1, y: 0, duration: 0.8 },
            "-=0.4"
          )
          .fromTo(
            ctaRef.current,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.6 },
            "-=0.2"
          );
      });
    };

    const initScrollTrigger = async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      initGSAP();
    };

    let introDelay = 0;
    try {
      if (!sessionStorage.getItem("bm-intro")) introDelay = 1800;
    } catch {
      /* SSR */
    }

    const timer = setTimeout(() => initScrollTrigger(), introDelay);

    return () => {
      clearTimeout(timer);
      ctx?.revert();
    };
  }, []);

  return (
    <section className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden">
      {/* Background: Video with Image fallback */}
      <div ref={imageRef} className="absolute inset-0 scale-110">
        <Image
          src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1920&q=90"
          alt="Luxury barbershop interior"
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          poster="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1920&q=90"
        >
          <source
            src="https://videos.pexels.com/video-files/7697788/7697788-hd_1920_1080_25fps.mp4"
            type="video/mp4"
          />
        </video>
      </div>

      {/* Gradient Overlays */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary-dark/70 via-primary-dark/50 to-primary-dark/90" />
      <div className="absolute inset-0 bg-gradient-to-r from-primary-dark/40 via-transparent to-transparent" />

      {/* Gold accent line */}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-24 bg-gradient-to-b from-transparent via-gold to-transparent hidden lg:block" />

      {/* Content */}
      <div className="relative z-10 container-luxury text-center">
        <div className="max-w-4xl mx-auto">
          <h1
            ref={titleRef}
            className="font-heading text-5xl md:text-7xl lg:text-8xl font-bold text-light leading-tight mb-6 opacity-0"
          >
            {dict.hero.title}
          </h1>

          <p
            ref={subtitleRef}
            className="text-light/70 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed opacity-0"
          >
            {dict.hero.subtitle}
          </p>

          <div
            ref={ctaRef}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 opacity-0"
          >
            <a
              href="#booking"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById("booking")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <button className="bg-gold text-primary-dark hover:bg-gold-light font-semibold tracking-wider uppercase text-sm px-10 py-4 gold-glow transition-all duration-300">
                {dict.hero.cta}
              </button>
            </a>
            <Link href={`/${locale}/services`}>
              <button className="border border-light/30 text-light hover:border-gold hover:text-gold tracking-wider uppercase text-sm px-10 py-4 transition-all duration-300">
                {dict.hero.ctaSecondary}
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-light/40"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      >
        <ArrowDown className="w-4 h-4" />
      </motion.div>
    </section>
  );
}
