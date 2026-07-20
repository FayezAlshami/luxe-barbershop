import Link from "next/link";
import { FooterContactSection } from "@/components/layout/FooterContactSection";
import { HomeLogoLink } from "@/components/layout/HomeLogoLink";
import { Scissors } from "lucide-react";
import { InstagramIcon, FacebookIcon, TikTokIcon } from "./SocialIcons";
import type { Locale, Dictionary } from "@/types";
import { branches } from "@/lib/data/branches";
import { getInstanceSocialLinks } from "@/lib/social";
import { siteBrandWordmark, type SiteSettings } from "@/lib/api/site-settings";

interface FooterProps {
  locale: Locale;
  dict: Dictionary;
  siteSettings?: SiteSettings | null;
}

export function Footer({ locale, dict, siteSettings }: FooterProps) {
  const brandWord = siteBrandWordmark(siteSettings);
  const navLinks = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/services`, label: dict.nav.services },
    { href: `/${locale}/gallery`, label: dict.nav.gallery },
    { href: `/${locale}/contact`, label: dict.nav.contact },
  ];

  const currentYear = new Date().getFullYear();
  const social = getInstanceSocialLinks(siteSettings);

  return (
    <footer className="bg-primary-dark border-t border-gold/20 mt-auto">
      <div className="container-luxury py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 md:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <HomeLogoLink
              locale={locale}
              className="group mb-4 flex items-center gap-2"
            >
              <Scissors
                className="w-5 h-5 text-gold"
                strokeWidth={1.5}
              />
              <span className="font-heading text-xl font-bold tracking-widest uppercase">
                {brandWord}
                <span className="text-gold">.</span>
              </span>
            </HomeLogoLink>
            <p className="text-light/60 text-sm leading-relaxed mb-6 max-w-52">
              {dict.footer.tagline}
            </p>
            {/* Social Icons */}
            <div className="flex items-center gap-4">
              <a
                href={social.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="text-light/50 hover:text-gold transition-colors duration-200"
              >
                <TikTokIcon className="w-5 h-5" />
              </a>
              <a
                href={social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="text-light/50 hover:text-gold transition-colors duration-200"
              >
                <InstagramIcon className="w-5 h-5" />
              </a>
              <a
                href={social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="text-light/50 hover:text-gold transition-colors duration-200"
              >
                <FacebookIcon className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold mb-5">
              {dict.footer.quickLinks}
            </h3>
            <ul className="space-y-3">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-light/60 hover:text-gold text-sm transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Branches */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold mb-5">
              {dict.footer.ourBranches}
            </h3>
            <ul className="space-y-4">
              {branches.map((branch) => (
                <li key={branch.id}>
                  <a
                    href={branch.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block group"
                  >
                    <p className="text-light/80 text-sm font-medium group-hover:text-gold transition-colors">
                      {branch.name}
                    </p>
                    <p className="text-light/50 text-xs mt-0.5">{branch.address}</p>
                    <p className="text-light/50 text-xs">{branch.city}</p>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold mb-5">
              {dict.nav.contact}
            </h3>
            <FooterContactSection
              locale={locale}
              dict={dict}
              initialSettings={siteSettings}
            />
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-light/40 text-xs">
            © {currentYear} LUXE Barber. {dict.footer.allRightsReserved}
          </p>
          <div className="flex items-center gap-1">
            <Scissors className="w-3 h-3 text-gold/50" strokeWidth={1.5} />
            <span className="text-light/30 text-xs">{dict.footer.signature}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
