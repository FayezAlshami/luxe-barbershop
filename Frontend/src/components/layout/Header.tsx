"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { FullscreenMenu } from "./FullscreenMenu";
import { HomeLogoLink } from "@/components/layout/HomeLogoLink";
import { SiteLogoImage } from "@/components/layout/SiteLogoImage";
import { useSiteBrandWordmark } from "@/lib/site-logo-client";
import type { SiteSettings } from "@/lib/api/site-settings";
import type { Locale, Dictionary } from "@/types";

interface HeaderProps {
  locale: Locale;
  dict: Dictionary;
  siteSettings?: SiteSettings | null;
}

export function Header({ locale, dict, siteSettings }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const brandWord = useSiteBrandWordmark(siteSettings);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/services`, label: dict.nav.services },
    { href: `/${locale}/gallery`, label: dict.nav.gallery },
    { href: `/${locale}/about`, label: dict.nav.about },
    { href: `/${locale}/contact`, label: dict.nav.contact },
  ];

  const isActive = (href: string) => {
    if (href === `/${locale}`) return pathname === `/${locale}` || pathname === `/${locale}/`;
    return pathname.startsWith(href);
  };

  return (
    <>
      <motion.header
        className="fixed top-0 left-0 right-0 z-50 will-change-[background-color,backdrop-filter]"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Background layer with transition */}
        <div
          className="absolute inset-0 transition-all duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            backgroundColor: scrolled ? "rgba(13, 13, 13, 0.92)" : "transparent",
            backdropFilter: scrolled ? "blur(16px) saturate(1.4)" : "blur(0px)",
            WebkitBackdropFilter: scrolled ? "blur(16px) saturate(1.4)" : "blur(0px)",
            borderBottom: scrolled
              ? "1px solid rgba(198, 167, 106, 0.15)"
              : "1px solid transparent",
            boxShadow: scrolled
              ? "0 4px 30px rgba(0, 0, 0, 0.3), 0 1px 0 rgba(198, 167, 106, 0.08)"
              : "none",
          }}
        />

        <div className="container-luxury relative z-10">
          <div
            className="flex items-center justify-between transition-[height] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ height: scrolled ? 64 : 80 }}
          >
            {/* Logo */}
            <HomeLogoLink
              locale={locale}
              className="group flex items-center gap-2"
            >
              <SiteLogoImage
                initialSettings={siteSettings}
                className="h-9 w-9 object-contain transition-transform duration-500 group-hover:scale-105"
              />
              <span className="font-heading text-xl font-bold tracking-widest uppercase">
                {brandWord}
                <span className="text-gold">.</span>
              </span>
            </HomeLogoLink>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm tracking-wider uppercase font-medium transition-colors duration-300 relative group ${
                    isActive(link.href) ? "text-gold" : "text-light/80 hover:text-light"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute -bottom-1 left-0 h-px bg-gold transition-all duration-300 ${
                      isActive(link.href) ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </Link>
              ))}
            </nav>

            {/* Right side: Language + Book CTA */}
            <div className="hidden md:flex items-center gap-4">
              <LanguageSwitcher locale={locale} pathname={pathname} />
              <a
                href={`/${locale}#booking`}
                onClick={(e) => {
                  if (pathname === `/${locale}` || pathname === `/${locale}/`) {
                    e.preventDefault();
                    document.getElementById("booking")?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }
                }}
              >
                <Button
                  size="sm"
                  className="bg-gold text-primary-dark hover:bg-gold-light font-semibold tracking-wider uppercase text-xs px-6 gold-glow transition-all duration-300"
                >
                  {dict.nav.bookNow}
                </Button>
              </a>
            </div>

            {/* Mobile: Language + Hamburger */}
            <div className="flex md:hidden items-center gap-3">
              <LanguageSwitcher locale={locale} pathname={pathname} compact />
              <motion.button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="w-11 h-11 flex items-center justify-center text-gold hover:text-gold-light transition-colors duration-300"
                whileTap={{ scale: 0.92 }}
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Fullscreen overlay menu */}
      <FullscreenMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        locale={locale}
        dict={dict}
        siteSettings={siteSettings}
      />
    </>
  );
}
