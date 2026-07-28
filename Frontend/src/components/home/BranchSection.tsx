"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { MapPin, Clock, ChevronRight } from "lucide-react";
import { BranchPhoneLines } from "@/components/branches/BranchPhoneLines";
import { resolveBranchHours } from "@/lib/branch-hours";
import { branchSocialUrls } from "@/lib/social";
import { InstagramIcon, FacebookIcon } from "@/components/layout/SocialIcons";
import type { PublicBranch, SiteText } from "@/types";
import {
  BRANCHES_UPDATED_EVENT,
  fetchPublicBranchesClient,
  resolvePublicBranches,
} from "@/lib/api/branches-public";
import { apiAssetUrl, withBasePath } from "@/lib/api/site-settings";

interface BranchSectionProps {
  branchesCopy: SiteText["branches"];
  initialBranches?: PublicBranch[] | null;
}

function fallbackPublicSrc(image: string): string {
  if (/^https?:\/\//i.test(image)) return image;
  const p = image.startsWith("/") ? image : `/${image}`;
  return withBasePath(p);
}

function branchImageSrc(branch: PublicBranch, fallback: string): string {
  if (branch.hero_image_url) {
    return apiAssetUrl(branch.hero_image_url) ?? branch.hero_image_url;
  }
  return fallbackPublicSrc(fallback);
}

function imageNeedsUnoptimized(src: string): boolean {
  return (
    src.startsWith("http") ||
    src.includes("/api-ingest") ||
    src.includes("/static/")
  );
}

const detailItemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      delay: 0.25 + i * 0.1,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  }),
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.3, ease: "easeIn" as const },
  },
};

export function BranchSection({
  branchesCopy,
  initialBranches,
}: BranchSectionProps) {
  const [branchList, setBranchList] = useState<PublicBranch[]>(() =>
    resolvePublicBranches(initialBranches),
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const activeBranch = branchList[activeIndex] ?? branchList[0];

  useEffect(() => {
    if (initialBranches?.length) setBranchList(resolvePublicBranches(initialBranches));
  }, [initialBranches]);

  useEffect(() => {
    void fetchPublicBranchesClient().then((data) => {
      if (data?.length) setBranchList(resolvePublicBranches(data));
    });
    const onUp = () => {
      void fetchPublicBranchesClient().then((data) => {
        if (data?.length) setBranchList(resolvePublicBranches(data));
      });
    };
    window.addEventListener(BRANCHES_UPDATED_EVENT, onUp as EventListener);
    return () =>
      window.removeEventListener(BRANCHES_UPDATED_EVENT, onUp as EventListener);
  }, []);

  const branchSources = useMemo(
    () =>
      branchList.map((branch) => {
        const src = branchImageSrc(branch, "/branches/dordrechtPhoto.jpeg");
        return {
          id: branch.uuid,
          name: branch.name,
          src,
          unoptimized: imageNeedsUnoptimized(src),
        };
      }),
    [branchList],
  );

  useEffect(() => {
    branchSources.forEach(({ src }) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [branchSources]);

  if (!activeBranch) return null;

  return (
    <section className="section-padding bg-primary-dark">
      <div className="container-luxury">
        <div className="text-center mb-16">
          <motion.h2
            className="font-heading text-4xl md:text-5xl font-bold text-light"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {branchesCopy.title}
          </motion.h2>
          <motion.p
            className="text-light/60 mt-6 max-w-xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {branchesCopy.subtitle}
          </motion.p>
        </div>

        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-0 border border-white/10"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="relative h-80 lg:h-auto lg:min-h-[560px] overflow-hidden bg-primary-dark">
            <div className="absolute top-6 left-6 z-20 flex items-baseline gap-1">
              <motion.span
                key={activeIndex}
                className="font-heading text-3xl font-bold text-gold"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                {String(activeIndex + 1).padStart(2, "0")}
              </motion.span>
              <span className="text-light/20 text-lg mx-1">/</span>
              <span className="text-light/25 text-lg">
                {String(branchList.length).padStart(2, "0")}
              </span>
            </div>

            {branchSources.map((branchImage, i) => {
              const isActive = branchImage.id === activeBranch.uuid;
              return (
                <motion.div
                  key={branchImage.id}
                  className="absolute inset-0"
                  initial={false}
                  animate={{ opacity: isActive ? 1 : 0 }}
                  transition={{
                    duration: 0.65,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{
                    zIndex: isActive ? 2 : 1,
                    pointerEvents: isActive ? "auto" : "none",
                  }}
                  aria-hidden={!isActive}
                >
                  <div
                    className={`absolute inset-0 ${isActive ? "animate-ken-burns" : ""}`}
                  >
                    <Image
                      src={branchImage.src}
                      alt={`${branchImage.name} branch`}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      unoptimized={branchImage.unoptimized}
                      priority={i === 0}
                    />
                  </div>
                </motion.div>
              );
            })}

            <div className="absolute inset-0 z-[3] bg-gradient-to-t from-primary-dark/70 via-primary-dark/15 to-primary-dark/25 pointer-events-none" />
            <div className="absolute inset-0 z-[3] bg-gradient-to-r from-transparent via-transparent to-primary-dark/30 pointer-events-none" />

            <AnimatePresence mode="wait">
              <motion.div
                key={activeBranch.uuid}
                className="absolute bottom-8 left-8 z-10"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{
                  duration: 0.55,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <span className="text-gold/80 text-[10px] font-semibold uppercase tracking-[0.3em]">
                  LUXE Barber
                </span>
                <p className="font-heading text-3xl font-bold text-light mt-1">
                  {activeBranch.name}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/5 z-20">
              <motion.div
                className="h-full bg-gold/70"
                animate={{
                  width: `${((activeIndex + 1) / branchList.length) * 100}%`,
                }}
                transition={{
                  duration: 1,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </div>
          </div>

          <LayoutGroup>
            <div className="bg-secondary-dark/60 p-8 lg:p-12 flex flex-col gap-0">
              {branchList.map((branch, i) => {
                const isActive = branch.uuid === activeBranch.uuid;
                const social = branchSocialUrls(branch);

                return (
                  <div
                    key={branch.uuid}
                    className={`group relative cursor-pointer border-b last:border-b-0 transition-colors duration-500 ${
                      isActive ? "border-gold/30" : "border-white/8"
                    }`}
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={() => setActiveIndex(i)}
                  >
                    <div className="relative py-6 pl-6">
                      {isActive && (
                        <motion.div
                          layoutId="branch-indicator"
                          className="absolute left-0 top-4 bottom-4 w-[2px] bg-gold"
                          transition={{
                            duration: 0.8,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      )}

                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-4">
                          <span
                            className={`font-heading text-xs tracking-widest transition-colors duration-500 ${
                              isActive ? "text-gold" : "text-light/20"
                            }`}
                          >
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <h3
                            className={`font-heading text-xl font-bold transition-colors duration-500 ${
                              isActive
                                ? "text-gold"
                                : "text-light group-hover:text-gold"
                            }`}
                          >
                            {branch.name}
                          </h3>
                        </div>
                        <ChevronRight
                          className={`w-4 h-4 transition-all duration-500 ${
                            isActive
                              ? "text-gold translate-x-1"
                              : "text-light/20 group-hover:text-gold group-hover:translate-x-1"
                          }`}
                        />
                      </div>

                      <AnimatePresence mode="wait">
                        {isActive && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{
                              height: {
                                duration: 0.7,
                                ease: [0.22, 1, 0.36, 1],
                              },
                              opacity: { duration: 0.5 },
                            }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-3 mb-5 pt-2 pl-8">
                              <motion.div
                                className="flex items-start gap-2.5 text-light/60 text-sm"
                                variants={detailItemVariants}
                                initial="hidden"
                                animate="visible"
                                exit="exit"
                                custom={0}
                              >
                                <MapPin className="w-3.5 h-3.5 text-gold mt-0.5 flex-shrink-0" />
                                <span>
                                  {branch.address}, {branch.city}
                                </span>
                              </motion.div>
                              <motion.div
                                variants={detailItemVariants}
                                initial="hidden"
                                animate="visible"
                                exit="exit"
                                custom={1}
                              >
                                <BranchPhoneLines
                                  branch={branch}
                                  branchesCopy={branchesCopy}
                                />
                              </motion.div>
                              <motion.div
                                className="flex items-start gap-2.5 text-light/60 text-sm"
                                variants={detailItemVariants}
                                initial="hidden"
                                animate="visible"
                                exit="exit"
                                custom={2}
                              >
                                <Clock className="w-3.5 h-3.5 text-gold mt-0.5 flex-shrink-0" />
                                <span>{resolveBranchHours(branch)}</span>
                              </motion.div>
                            </div>
                            <motion.div
                              className="pl-8 flex flex-wrap items-center gap-x-5 gap-y-2"
                              variants={detailItemVariants}
                              initial="hidden"
                              animate="visible"
                              exit="exit"
                              custom={3}
                            >
                              <a
                                href={branch.map_url ?? "#"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-gold text-xs font-semibold uppercase tracking-widest hover:text-gold-light transition-colors duration-300"
                              >
                                {branchesCopy.viewOnMap}
                                <ChevronRight className="w-3 h-3" />
                              </a>
                              {social.instagramUrl ? (
                                <a
                                  href={social.instagramUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-light/55 hover:text-gold text-xs font-semibold uppercase tracking-widest transition-colors duration-300"
                                >
                                  <InstagramIcon className="w-4 h-4" />
                                  {branchesCopy.instagram}
                                </a>
                              ) : null}
                              {social.facebookUrl ? (
                                <a
                                  href={social.facebookUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-light/55 hover:text-gold text-xs font-semibold uppercase tracking-widest transition-colors duration-300"
                                >
                                  <FacebookIcon className="w-4 h-4" />
                                  {branchesCopy.facebook}
                                </a>
                              ) : null}
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {!isActive && (
                        <p className="text-light/30 text-sm pl-8 transition-colors duration-500 group-hover:text-light/50">
                          {branch.address}, {branch.city}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </LayoutGroup>
        </motion.div>
      </div>
    </section>
  );
}
