"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Scissors, ArrowUpRight } from "lucide-react";
import { getInstanceSocialLinks } from "@/lib/social";
import { fetchPublicBranchesClient, resolvePublicBranches } from "@/lib/api/branches-public";
import { InstagramIcon, TikTokIcon, FacebookIcon } from "./SocialIcons";
import { HomeLogoLink } from "@/components/layout/HomeLogoLink";
import { useSiteBrandWordmark } from "@/lib/site-logo-client";
import type { SiteSettings } from "@/lib/api/site-settings";
import type { SiteText } from "@/types";

interface FullscreenMenuProps {
  open: boolean;
  onClose: () => void;
  nav: SiteText["nav"];
  siteSettings?: SiteSettings | null;
}

const NAV_IMAGES: Record<string, string> = {
  home: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&q=80",
  services: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&q=80",
  gallery: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=1200&q=80",
  about: "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1200&q=80",
  contact: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80",
};

type EaseTuple = [number, number, number, number];
const EASE: EaseTuple = [0.22, 1, 0.36, 1];

const overlayVariants = {
  closed: { opacity: 0 },
  open: { opacity: 1, transition: { duration: 0.5, ease: EASE } },
  exit: { opacity: 0, transition: { duration: 0.4, ease: EASE } },
};

const contentVariants = {
  closed: { opacity: 0, scale: 0.96 },
  open: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.6, ease: EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    transition: { duration: 0.35, ease: EASE },
  },
};

const itemVariants = {
  closed: { opacity: 0, x: -40, filter: "blur(6px)" },
  open: (i: number) => ({
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.65,
      delay: 0.2 + i * 0.08,
      ease: EASE,
    },
  }),
  exit: {
    opacity: 0,
    x: -20,
    transition: { duration: 0.2 },
  },
};

const imageVariants = {
  initial: { opacity: 0, scale: 1.08, filter: "blur(8px)" },
  animate: {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: EASE },
  },
  exit: {
    opacity: 0,
    scale: 1.04,
    filter: "blur(4px)",
    transition: { duration: 0.35 },
  },
};

export function FullscreenMenu({ open, onClose, nav, siteSettings }: FullscreenMenuProps) {
  const pathname = usePathname();
  const brandWord = useSiteBrandWordmark(siteSettings);
  const [branchList, setBranchList] = useState(() => resolvePublicBranches(null));

  useEffect(() => {
    void fetchPublicBranchesClient().then((data) => {
      if (data?.length) setBranchList(resolvePublicBranches(data));
    });
  }, []);

  const social = getInstanceSocialLinks(branchList);

  const navLinks = [
    { key: "home", href: "/", label: nav.home },
    { key: "services", href: "/services", label: nav.services },
    { key: "gallery", href: "/gallery", label: nav.gallery },
    { key: "about", href: "/about", label: nav.about },
    { key: "contact", href: "/contact", label: nav.contact },
  ];

  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const currentNavKey = useMemo(() => {
    if (pathname === "/" || pathname === "") return "home";
    if (pathname.startsWith("/services")) return "services";
    if (pathname.startsWith("/gallery")) return "gallery";
    if (pathname.startsWith("/about")) return "about";
    if (pathname.startsWith("/contact")) return "contact";
    return "home";
  }, [pathname]);

  const previewKey = hoveredKey ?? currentNavKey;

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      setHoveredKey(null);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100]"
          variants={overlayVariants}
          initial="closed"
          animate="open"
          exit="exit"
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-[#060606]/97 backdrop-blur-xl" />
          <div className="absolute inset-0 menu-noise-texture opacity-[0.035]" />
          <div className="absolute inset-0 bg-gradient-to-br from-gold/[0.03] via-transparent to-gold/[0.02]" />

          {/* Content */}
          <motion.div
            className="relative z-10 flex flex-col h-full"
            variants={contentVariants}
            initial="closed"
            animate="open"
            exit="exit"
          >
            {/* Header bar */}
            <div className="flex items-center justify-between px-6 sm:px-10 lg:px-16 h-20">
              <HomeLogoLink
                onAfterClick={onClose}
                className="flex items-center gap-2 group"
              >
                <Scissors
                  className="w-5 h-5 text-gold transition-transform duration-500 group-hover:rotate-45"
                  strokeWidth={1.5}
                />
                <span className="font-heading text-xl font-bold tracking-widest uppercase text-light">
                  {brandWord}
                  <span className="text-gold">.</span>
                </span>
              </HomeLogoLink>

              {/* Close button */}
              <motion.button
                type="button"
                onClick={onClose}
                className="relative w-12 h-12 border border-gold/40 flex items-center justify-center text-gold hover:border-gold hover:shadow-[0_0_24px_rgba(198,167,106,0.25)] transition-all duration-300 group"
                whileHover={{ rotate: 90 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Main area */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
              {/* Left: Navigation */}
              <div className="flex-1 flex flex-col justify-center px-6 sm:px-10 lg:px-16 lg:max-w-[55%]">
                <nav
                  className="space-y-1 sm:space-y-2"
                  onMouseLeave={() => setHoveredKey(null)}
                >
                  {navLinks.map((link, i) => {
                    const isHovered = hoveredKey === link.key;
                    const isCurrentPage = currentNavKey === link.key;
                    return (
                      <motion.div
                        key={link.key}
                        variants={itemVariants}
                        initial="closed"
                        animate="open"
                        exit="exit"
                        custom={i}
                      >
                        <Link
                          href={link.href}
                          onClick={onClose}
                          onMouseEnter={() => setHoveredKey(link.key)}
                          onFocus={() => setHoveredKey(link.key)}
                          className="group flex items-center gap-4 sm:gap-6 py-4 sm:py-5 border-b border-white/[0.04] transition-colors duration-300"
                        >
                          {/* Counter: gold for current page or hover */}
                          <span
                            className={`font-heading text-xs sm:text-sm tracking-[0.2em] transition-colors duration-300 ${
                              isHovered || isCurrentPage ? "text-gold" : "text-white/15"
                            }`}
                          >
                            {String(i + 1).padStart(2, "0")}
                          </span>

                          {/* Label: gold for current page, white on hover, dim otherwise */}
                          <span
                            className={`font-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-wider uppercase transition-all duration-300 ${
                              isHovered
                                ? "text-light"
                                : isCurrentPage
                                  ? "text-gold"
                                  : "text-white/20 group-hover:text-light"
                            }`}
                          >
                            {link.label}
                          </span>

                          {/* Arrow: only appears on hover */}
                          <ArrowUpRight
                            className={`w-5 h-5 sm:w-6 sm:h-6 ml-auto transition-all duration-300 ${
                              isHovered
                                ? "text-gold opacity-100 translate-x-0"
                                : "text-white/10 opacity-0 -translate-x-4"
                            }`}
                          />
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>

                {/* Social row below nav on mobile/tablet */}
                <motion.div
                  className="mt-10 lg:mt-14 flex items-center gap-6"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { delay: 0.6, duration: 0.5 } }}
                  exit={{ opacity: 0 }}
                >
                  <a
                    href={social.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/25 hover:text-gold transition-colors duration-300"
                    aria-label="TikTok"
                  >
                    <TikTokIcon className="w-5 h-5" />
                  </a>
                  <a
                    href={social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/25 hover:text-gold transition-colors duration-300"
                    aria-label="Instagram"
                  >
                    <InstagramIcon className="w-5 h-5" />
                  </a>
                  <a
                    href={social.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/25 hover:text-gold transition-colors duration-300"
                    aria-label="Facebook"
                  >
                    <FacebookIcon className="w-5 h-5" />
                  </a>
                  <span className="ml-auto text-white/10 text-[10px] tracking-[0.25em] uppercase hidden sm:block">
                    Premium Barbershop
                  </span>
                </motion.div>
              </div>

              {/* Right: Image preview (hidden on small mobile) */}
              <div className="hidden md:flex flex-1 items-center justify-center p-6 lg:p-12 lg:max-w-[45%]">
                <div className="relative w-full h-full max-h-[65vh] overflow-hidden">
                  {/* Corner accents */}
                  <div className="absolute top-0 left-0 w-8 h-8 border-t border-l border-gold/30 z-10" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t border-r border-gold/30 z-10" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b border-l border-gold/30 z-10" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b border-r border-gold/30 z-10" />

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={previewKey}
                      className="absolute inset-0"
                      variants={imageVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                    >
                      <Image
                        src={NAV_IMAGES[previewKey] || NAV_IMAGES.home}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="(max-width: 1024px) 50vw, 45vw"
                        priority
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#060606]/60 via-transparent to-[#060606]/30" />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#060606]/30 to-transparent" />
                    </motion.div>
                  </AnimatePresence>

                  {/* Label on image */}
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={previewKey}
                      className="absolute bottom-6 left-6 z-10 font-heading text-sm tracking-[0.3em] uppercase text-gold/70"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: 0.15, duration: 0.4 } }}
                      exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
                    >
                      {navLinks.find((l) => l.key === previewKey)?.label}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Book Now */}
            <motion.div
              className="px-6 sm:px-10 lg:px-16 pb-6 sm:pb-8"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.55, duration: 0.5 } }}
              exit={{ opacity: 0, y: 20, transition: { duration: 0.2 } }}
            >
              <Link href="/#booking" onClick={onClose} className="block">
                <button
                  type="button"
                  className="w-full py-4 bg-gold text-primary-dark font-heading font-bold text-sm sm:text-base tracking-[0.2em] uppercase transition-all duration-300 hover:bg-gold-light menu-book-glow"
                >
                  {nav.bookNow}
                </button>
              </Link>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
