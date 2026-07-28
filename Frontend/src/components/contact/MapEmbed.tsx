"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Phone, Clock, MessageCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GLOBAL_TIKTOK } from "@/lib/social";
import { resolveBranchContact, telHref } from "@/lib/branch-contact";
import { resolveBranchHours } from "@/lib/branch-hours";
import { branchSocialUrls } from "@/lib/social";
import { buildDirectWhatsAppUrl } from "@/lib/whatsapp";
import { InstagramIcon, TikTokIcon, FacebookIcon } from "@/components/layout/SocialIcons";
import {
  BRANCHES_UPDATED_EVENT,
  fetchPublicBranchesClient,
  getBranchMapEmbedSrc,
  resolvePublicBranches,
} from "@/lib/api/branches-public";
import { siteText } from "@/lib/site-text";
import type { PublicBranch, SiteText } from "@/types";

const GOLD_PIN = "#C6A76A";

function GoldMapMarker() {
  return (
    <svg
      width="52"
      height="62"
      viewBox="0 0 48 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className="drop-shadow-[0_4px_12px_rgba(0,0,0,0.55)]"
    >
      <path
        d="M24 4C14.5 4 7 11.6 7 21.2c0 11.2 17 30.8 17 30.8s17-19.6 17-30.8C41 11.6 33.5 4 24 4z"
        fill={GOLD_PIN}
        stroke="rgba(0,0,0,0.35)"
        strokeWidth="1"
      />
      <circle cx="24" cy="21" r="6" fill="var(--primary-dark, #0f0f0f)" opacity="0.92" />
    </svg>
  );
}

interface ContactSectionProps {
  contact: SiteText["contact"];
  branches: SiteText["branches"];
  initialBranchList?: PublicBranch[] | null;
}

export function ContactSection({
  contact,
  branches: branchesCopy,
  initialBranchList,
}: ContactSectionProps) {
  const [branchList, setBranchList] = useState<PublicBranch[]>(() =>
    resolvePublicBranches(initialBranchList),
  );
  const [activeBranch, setActiveBranch] = useState<PublicBranch>(
    () => resolvePublicBranches(initialBranchList)[0]!,
  );
  const branchContact = resolveBranchContact(activeBranch);

  useEffect(() => {
    const list = resolvePublicBranches(initialBranchList);
    if (list.length) {
      setBranchList(list);
      setActiveBranch((prev) => list.find((b) => b.uuid === prev.uuid) ?? list[0]!);
    }
  }, [initialBranchList]);

  useEffect(() => {
    void fetchPublicBranchesClient().then((data) => {
      if (!data?.length) return;
      const list = resolvePublicBranches(data);
      setBranchList(list);
      setActiveBranch((prev) => list.find((b) => b.uuid === prev.uuid) ?? list[0]!);
    });
    const onUp = () => {
      void fetchPublicBranchesClient().then((data) => {
        if (!data?.length) return;
        const list = resolvePublicBranches(data);
        setBranchList(list);
        setActiveBranch((prev) => list.find((b) => b.uuid === prev.uuid) ?? list[0]!);
      });
    };
    window.addEventListener(BRANCHES_UPDATED_EVENT, onUp as EventListener);
    return () =>
      window.removeEventListener(BRANCHES_UPDATED_EVENT, onUp as EventListener);
  }, []);

  const branchSocial = branchSocialUrls(activeBranch);

  return (
    <section className="section-padding bg-primary-dark">
      <div className="container-luxury">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div className="mb-8">
              <p className="text-light/40 text-xs uppercase tracking-widest font-semibold mb-4">
                {siteText.booking.selectBranch}
              </p>
              <div className="flex flex-wrap gap-2">
                {branchList.map((branch) => (
                  <button
                    key={branch.uuid}
                    type="button"
                    onClick={() => setActiveBranch(branch)}
                    className={`px-4 py-2 text-sm font-medium uppercase tracking-wider border transition-all duration-200 ${
                      activeBranch.uuid === branch.uuid
                        ? "bg-gold text-primary-dark border-gold"
                        : "border-white/20 text-light/70 hover:border-gold/40 hover:text-light"
                    }`}
                  >
                    {branch.name}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeBranch.uuid}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="font-heading text-3xl font-bold text-light mb-2">
                  LUXE Barber
                </h2>
                <p className="text-gold font-medium mb-6">{activeBranch.name}</p>

                <div className="space-y-5 mb-8">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 border border-gold/30 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4 text-gold" />
                    </div>
                    <div>
                      <p className="text-light/40 text-xs uppercase tracking-widest font-semibold mb-1">
                        {contact.address}
                      </p>
                      <p className="text-light">{activeBranch.address}</p>
                      <p className="text-light/70">{activeBranch.city}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 border border-gold/30 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-4 h-4 text-gold" />
                    </div>
                    <div>
                      <div className="space-y-3">
                        {branchContact.lines.map((line) => (
                          <div key={line.slot}>
                            <p className="text-light/40 text-xs uppercase tracking-widest font-semibold mb-1">
                              {line.type === "landline"
                                ? branchesCopy.landline
                                : contact.phone}
                            </p>
                            <a
                              href={telHref(line.number)}
                              className="text-light hover:text-gold transition-colors"
                            >
                              {line.number}
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 border border-gold/30 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-4 h-4 text-gold" />
                    </div>
                    <div>
                      <p className="text-light/40 text-xs uppercase tracking-widest font-semibold mb-1">
                        {contact.hours}
                      </p>
                      <p className="text-light/70 text-sm leading-relaxed">
                        {resolveBranchHours(activeBranch)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mb-10">
                  <a
                    href={buildDirectWhatsAppUrl(branchContact.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1"
                  >
                    <Button className="w-full bg-green-600 hover:bg-green-500 text-white font-semibold tracking-wider uppercase text-xs rounded-none flex items-center justify-center gap-2">
                      <MessageCircle className="w-4 h-4" />
                      {contact.chatOnWhatsapp}
                    </Button>
                  </a>
                  <a
                    href={
                      branchContact.footerTelNumber
                        ? telHref(branchContact.footerTelNumber)
                        : "tel:"
                    }
                    className="flex-1"
                  >
                    <Button
                      variant="outline"
                      className="w-full border-gold/40 text-gold hover:bg-gold hover:text-primary-dark rounded-none text-xs tracking-wider uppercase bg-transparent flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      {contact.callUs}
                    </Button>
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="border-t border-white/10 pt-8">
              <p className="text-light/40 text-xs uppercase tracking-widest font-semibold mb-4">
                {contact.socialLinks}
              </p>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeBranch.uuid}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-wrap items-center gap-x-6 gap-y-3"
                >
                  <a
                    href={GLOBAL_TIKTOK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-light/50 hover:text-gold transition-colors group"
                  >
                    <TikTokIcon className="w-5 h-5" />
                    <span className="text-sm group-hover:text-gold">TikTok</span>
                  </a>
                  {branchSocial.instagramUrl ? (
                    <a
                      href={branchSocial.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-light/50 hover:text-gold transition-colors group"
                    >
                      <InstagramIcon className="w-5 h-5" />
                      <span className="text-sm group-hover:text-gold">
                        {branchesCopy.instagram}
                      </span>
                    </a>
                  ) : null}
                  {branchSocial.facebookUrl ? (
                    <a
                      href={branchSocial.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-light/50 hover:text-gold transition-colors group"
                    >
                      <FacebookIcon className="w-5 h-5" />
                      <span className="text-sm group-hover:text-gold">
                        {branchesCopy.facebook}
                      </span>
                    </a>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="flex flex-col gap-4"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeBranch.uuid}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="relative w-full flex-1 min-h-96 border border-gold/20 overflow-hidden bg-[#1a1816]"
              >
                <iframe
                  src={getBranchMapEmbedSrc(activeBranch)}
                  width="100%"
                  height="100%"
                  style={{ border: 0, minHeight: "400px" }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title={`${activeBranch.name} - ${contact.openInGoogleMaps}`}
                  className="absolute inset-0 h-full w-full brightness-[0.72] contrast-[1.1] saturate-[0.88]"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary-dark/35 via-transparent to-primary-dark/45"
                  aria-hidden
                />
                <div className="pointer-events-none absolute left-1/2 top-[55%] z-[2] -translate-x-1/2 -translate-y-[93%]">
                  <GoldMapMarker />
                </div>
              </motion.div>
            </AnimatePresence>

            <a
              href={activeBranch.map_url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex"
            >
              <Button
                variant="outline"
                className="w-full sm:w-auto border-gold/50 text-gold hover:bg-gold/10 rounded-none text-xs tracking-wider uppercase bg-transparent gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                {contact.openInGoogleMaps}
              </Button>
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
