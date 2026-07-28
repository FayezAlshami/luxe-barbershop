"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  InstagramIcon,
  TikTokIcon,
  FacebookIcon,
} from "@/components/layout/SocialIcons";
import {
  getInstanceSocialLinks,
  GLOBAL_TIKTOK,
  instagramHandleFromUrl,
  tiktokHandleFromAccounts,
} from "@/lib/social";
import {
  BRANCHES_UPDATED_EVENT,
  fetchPublicBranchesClient,
  resolvePublicBranches,
} from "@/lib/api/branches-public";
import type { PublicBranch, SiteText } from "@/types";

interface SocialSectionProps {
  social: SiteText["social"];
  initialBranches?: PublicBranch[] | null;
}

const ease = [0.22, 1, 0.36, 1] as [number, number, number, number];

function buildSocialLinks(branches: PublicBranch[]) {
  const links = getInstanceSocialLinks(branches);
  return [
    {
      name: "TikTok",
      url: GLOBAL_TIKTOK,
      icon: TikTokIcon,
      handle: tiktokHandleFromAccounts(branches),
      platformColor: "#ffffff",
    },
    {
      name: "Instagram",
      url: links.instagram,
      icon: InstagramIcon,
      handle: instagramHandleFromUrl(links.instagram),
      platformColor: "#E1306C",
    },
    {
      name: "Facebook",
      url: links.facebook,
      icon: FacebookIcon,
      handle: "Facebook",
      platformColor: "#1877F2",
    },
  ];
}

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.2, delayChildren: 0.3 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 50, rotateY: -90, scale: 0.5 },
  visible: {
    opacity: 1,
    y: 0,
    rotateY: 0,
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 100,
      damping: 12,
      duration: 0.8,
    },
  },
};

export function SocialSection({ social, initialBranches }: SocialSectionProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [branchList, setBranchList] = useState<PublicBranch[]>(() =>
    resolvePublicBranches(initialBranches),
  );

  useEffect(() => {
    if (initialBranches?.length) {
      setBranchList(resolvePublicBranches(initialBranches));
    }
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

  const socialLinks = useMemo(
    () => buildSocialLinks(branchList),
    [branchList],
  );

  return (
    <section className="section-padding bg-primary-dark border-t border-gold/20">
      <div className="container-luxury">
        <div className="text-center mb-14">
          <motion.h2
            className="font-heading text-4xl md:text-5xl font-bold text-light"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {social.title}
          </motion.h2>
          <motion.p
            className="text-light/60 mt-6 max-w-xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {social.subtitle}
          </motion.p>
        </div>

        <motion.div
          className="flex flex-col sm:flex-row items-center justify-center gap-8 md:gap-16"
          style={{ perspective: 800 }}
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          {socialLinks.map((item, i) => {
            const isHovered = hoveredIndex === i;
            const Icon = item.icon;

            return (
              <motion.a
                key={item.name}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col items-center gap-4 text-light/40 transition-colors duration-300"
                variants={itemVariants}
                onHoverStart={() => setHoveredIndex(i)}
                onHoverEnd={() => setHoveredIndex(null)}
                whileTap={{ scale: 0.95 }}
              >
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{
                    duration: 3 + i * 0.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  <motion.div
                    className="relative w-20 h-20 flex items-center justify-center overflow-visible"
                    animate={{
                      borderColor: isHovered
                        ? item.platformColor
                        : "rgba(255,255,255,0.1)",
                      backgroundColor: isHovered
                        ? `${item.platformColor}0D`
                        : "transparent",
                      boxShadow: isHovered
                        ? `0 0 30px ${item.platformColor}40, 0 0 60px ${item.platformColor}15`
                        : "0 0 0px transparent",
                    }}
                    transition={{ duration: 0.4, ease }}
                    style={{ border: "1px solid rgba(255,255,255,0.1)" }}
                  >
                    <motion.div
                      className="absolute inset-0 pointer-events-none"
                      animate={{
                        opacity: isHovered ? 1 : 0,
                        scale: isHovered ? 1.5 : 0.5,
                      }}
                      transition={{ duration: 0.5 }}
                      style={{
                        background: `radial-gradient(circle, ${item.platformColor}25 0%, transparent 70%)`,
                      }}
                    />

                    {[
                      { pos: "top-0 left-0", border: "border-t border-l", x: -4, y: -4 },
                      { pos: "top-0 right-0", border: "border-t border-r", x: 4, y: -4 },
                      { pos: "bottom-0 left-0", border: "border-b border-l", x: -4, y: 4 },
                      { pos: "bottom-0 right-0", border: "border-b border-r", x: 4, y: 4 },
                    ].map((corner, ci) => (
                      <motion.div
                        key={ci}
                        className={`absolute ${corner.pos} ${corner.border} pointer-events-none`}
                        animate={{
                          width: isHovered ? 16 : 12,
                          height: isHovered ? 16 : 12,
                          x: isHovered ? corner.x : 0,
                          y: isHovered ? corner.y : 0,
                          borderColor: isHovered
                            ? item.platformColor
                            : "transparent",
                        }}
                        transition={{ duration: 0.4, ease }}
                      />
                    ))}

                    <motion.div
                      className="relative z-10"
                      animate={{
                        rotate: isHovered ? 360 : 0,
                        color: isHovered
                          ? item.platformColor
                          : "rgba(244,244,244,0.4)",
                      }}
                      transition={{
                        rotate: { duration: 0.6, ease: "easeInOut" },
                        color: { duration: 0.3 },
                      }}
                    >
                      <Icon className="w-7 h-7" />
                    </motion.div>
                  </motion.div>
                </motion.div>

                <div className="text-center">
                  <motion.p
                    className="font-semibold text-sm tracking-wider uppercase"
                    animate={{
                      color: isHovered
                        ? item.platformColor
                        : "rgba(244,244,244,0.4)",
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    {item.name}
                  </motion.p>
                  <motion.p
                    className="text-xs mt-0.5"
                    animate={{
                      color: isHovered
                        ? "rgba(244,244,244,0.6)"
                        : "rgba(244,244,244,0.2)",
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    {item.handle}
                  </motion.p>
                </div>
              </motion.a>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
