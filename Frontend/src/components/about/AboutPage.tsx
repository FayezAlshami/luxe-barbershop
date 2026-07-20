"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useTransform,
  useSpring,
} from "framer-motion";
import { MapPin, ArrowUpRight, Scissors } from "lucide-react";
import { branches } from "@/lib/data/branches";
import { resolveBranchHours } from "@/lib/branch-hours";
import { GLOBAL_TIKTOK } from "@/lib/social";
import {
  fetchPublicSiteSettingsClient,
  SITE_SETTINGS_UPDATED_EVENT,
  type SiteSettings,
} from "@/lib/api/site-settings";
import { TikTokIcon } from "@/components/layout/SocialIcons";
import { isRTL } from "@/lib/i18n/config";
import type { Dictionary, Locale } from "@/types";

type EaseTuple = [number, number, number, number];
const EASE: EaseTuple = [0.22, 1, 0.36, 1];

/* ══════════════════════════════════════════════════════════════════
   ANIMATION PRIMITIVES
══════════════════════════════════════════════════════════════════ */

/* ── Count-up hook ───────────────────────────────────────────────── */
function useCountUp(target: number, duration: number, active: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    let startTime: number | null = null;
    let rafId: number;
    function step(ts: number) {
      if (startTime === null) startTime = ts;
      const elapsed = ts - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out quart — fast start, slow finish
      const eased = 1 - Math.pow(1 - progress, 4);
      setCount(Math.round(target * eased));
      if (progress < 1) rafId = requestAnimationFrame(step);
    }
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, target, duration]);
  return count;
}

/* ── Animated stat with count-up ────────────────────────────────── */
function CountUpStat({
  value,
  label,
  delay,
  inView,
  duration = 1800,
}: {
  value: string;
  label: string;
  delay: number;
  inView: boolean;
  duration?: number;
}) {
  // Parse  e.g. "15K+" → prefix:"", num:15, suffix:"K+"
  //              "+5"  → prefix:"+", num:5,  suffix:""
  //              "3"   → prefix:"", num:3,   suffix:""
  const match = value.match(/^([^0-9]*)(\d+)([^0-9]*)$/);
  const prefix = match?.[1] ?? "";
  const numeric = parseInt(match?.[2] ?? "0", 10);
  const suffix = match?.[3] ?? "";

  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!inView) return;
    const t = setTimeout(() => setStarted(true), delay * 1000);
    return () => clearTimeout(t);
  }, [inView, delay]);

  const count = useCountUp(numeric, duration, started);

  return (
    <motion.div
      className="text-center"
      initial={{ opacity: 0, y: 36 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.85, delay, ease: EASE }}
    >
      {/* Number */}
      <div className="overflow-hidden">
        <motion.p
          className="font-heading text-5xl md:text-6xl lg:text-7xl font-bold text-gold leading-none tabular-nums"
          initial={{ y: "100%" }}
          animate={inView ? { y: "0%" } : {}}
          transition={{ duration: 0.9, delay: delay + 0.08, ease: EASE }}
        >
          {prefix}
          {count}
          {suffix}
        </motion.p>
      </div>
      {/* Animated underline */}
      <motion.div
        className="mx-auto mt-3 mb-2 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent"
        initial={{ scaleX: 0 }}
        animate={inView ? { scaleX: 1 } : {}}
        transition={{ duration: 0.8, delay: delay + 0.5, ease: EASE }}
        style={{ width: 48 }}
      />
      {/* Label */}
      <motion.p
        className="text-[10px] font-semibold uppercase tracking-[0.22em] text-light/40"
        initial={{ opacity: 0, y: 6 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, delay: delay + 0.6 }}
      >
        {label}
      </motion.p>
    </motion.div>
  );
}

/* ── Word-split reveal (for large headings) ──────────────────────── */
function WordReveal({
  text,
  className = "",
  delay = 0,
  stagger = 0.06,
  inView,
  isRtl = false,
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  inView: boolean;
  /** Per-word inline motion breaks Arabic cursive shaping — use one block instead */
  isRtl?: boolean;
}) {
  if (isRtl) {
    return (
      <span className={className} aria-label={text}>
        <span className="inline-block max-w-full overflow-hidden leading-tight">
          <motion.span
            className="inline-block"
            initial={{ y: "110%", opacity: 0 }}
            animate={inView ? { y: "0%", opacity: 1 } : { y: "110%", opacity: 0 }}
            transition={{ duration: 0.75, delay, ease: EASE }}
          >
            {text}
          </motion.span>
        </span>
      </span>
    );
  }

  const words = text.split(" ");
  return (
    <span className={className} aria-label={text}>
      {words.map((word, i) => (
        <span key={i} className="inline-block overflow-hidden leading-tight">
          <motion.span
            className="inline-block"
            initial={{ y: "110%", opacity: 0 }}
            animate={inView ? { y: "0%", opacity: 1 } : { y: "110%", opacity: 0 }}
            transition={{ duration: 0.7, delay: delay + i * stagger, ease: EASE }}
          >
            {word}
          </motion.span>
          {i < words.length - 1 && (
            <span className="inline-block">&nbsp;</span>
          )}
        </span>
      ))}
    </span>
  );
}

/* ── Blur-word reveal (for body paragraphs) ──────────────────────── */
function BlurWordReveal({
  text,
  className = "",
  delay = 0,
  inView,
  isRtl = false,
}: {
  text: string;
  className?: string;
  delay?: number;
  inView: boolean;
  isRtl?: boolean;
}) {
  if (isRtl) {
    return (
      <motion.span
        className={className}
        aria-label={text}
        initial={{ opacity: 0, filter: "blur(8px)", y: 10 }}
        animate={
          inView
            ? { opacity: 1, filter: "blur(0px)", y: 0 }
            : { opacity: 0, filter: "blur(8px)", y: 10 }
        }
        transition={{
          duration: 0.6,
          delay,
          ease: [0.25, 0.46, 0.45, 0.94],
        }}
      >
        {text}
      </motion.span>
    );
  }

  const words = text.split(" ");
  // Cap individual word delay so total animation ≤ ~1.8 s
  const stagger = Math.min(0.035, 1.4 / Math.max(words.length, 1));
  return (
    <span className={className} aria-label={text}>
      {words.map((word, i) => (
        <motion.span
          key={i}
          className="inline-block"
          initial={{ opacity: 0, filter: "blur(8px)", y: 10 }}
          animate={
            inView
              ? { opacity: 1, filter: "blur(0px)", y: 0 }
              : { opacity: 0, filter: "blur(8px)", y: 10 }
          }
          transition={{
            duration: 0.55,
            delay: delay + i * stagger,
            ease: [0.25, 0.46, 0.45, 0.94],
          }}
        >
          {word}
          {i < words.length - 1 ? "\u00A0" : ""}
        </motion.span>
      ))}
    </span>
  );
}

/* ── Character reveal (for short quotes) ────────────────────────── */
function CharReveal({
  text,
  className = "",
  delay = 0,
  inView,
  isRtl = false,
}: {
  text: string;
  className?: string;
  delay?: number;
  inView: boolean;
  /** Per-glyph motion breaks Arabic joining — fade whole quote instead */
  isRtl?: boolean;
}) {
  if (isRtl) {
    return (
      <span className={className} aria-label={text}>
        <motion.span
          className="block"
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.65, delay, ease: EASE }}
        >
          {text}
        </motion.span>
      </span>
    );
  }

  const chars = text.split("");
  const stagger = Math.min(0.03, 1.5 / Math.max(chars.length, 1));
  return (
    <span className={className} aria-label={text}>
      {chars.map((char, i) => (
        <motion.span
          key={i}
          className="inline-block whitespace-pre"
          initial={{ opacity: 0, y: 14, rotateX: -60 }}
          animate={inView ? { opacity: 1, y: 0, rotateX: 0 } : {}}
          transition={{
            duration: 0.45,
            delay: delay + i * stagger,
            ease: EASE,
          }}
          style={{ transformOrigin: "bottom center", display: "inline-block" }}
        >
          {char}
        </motion.span>
      ))}
    </span>
  );
}

/* ── Line reveal (masked slide-up) ──────────────────────────────── */
function LineReveal({
  children,
  delay = 0,
  inView,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  inView: boolean;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: "105%" }}
        animate={inView ? { y: "0%" } : { y: "105%" }}
        transition={{ duration: 0.85, delay, ease: EASE }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ── Gold divider ────────────────────────────────────────────────── */
function GoldLine({ delay = 0, inView }: { delay?: number; inView: boolean }) {
  return (
    <motion.div
      className="h-px bg-gradient-to-r from-transparent via-gold to-transparent"
      initial={{ scaleX: 0, opacity: 0 }}
      animate={inView ? { scaleX: 1, opacity: 1 } : {}}
      transition={{ duration: 1.1, delay, ease: EASE }}
      style={{ originX: 0.5 }}
    />
  );
}

/* ── 3D tilt pillar card ─────────────────────────────────────────── */
function PillarCard({
  icon,
  title,
  body,
  delay,
  inView,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  delay: number;
  inView: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useTransform(y, [-50, 50], [6, -6]);
  const rotateY = useTransform(x, [-50, 50], [-6, 6]);
  const smoothRotX = useSpring(rotateX, { stiffness: 200, damping: 20 });
  const smoothRotY = useSpring(rotateY, { stiffness: 200, damping: 20 });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    x.set(e.clientX - rect.left - rect.width / 2);
    y.set(e.clientY - rect.top - rect.height / 2);
  }
  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.div
      ref={cardRef}
      style={{ rotateX: smoothRotX, rotateY: smoothRotY, transformPerspective: 800 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, y: 50 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.8, delay, ease: EASE }}
      className="group relative border border-gold/15 bg-gradient-to-b from-secondary-dark/50 to-[#0a0a0a] p-8 cursor-default"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
      <div className="absolute top-3 right-3 w-1 h-1 rounded-full bg-gold/30 group-hover:bg-gold/80 transition-colors duration-500" />

      <div className="mb-6 flex items-center justify-center w-12 h-12 border border-gold/20 bg-gold/5 text-gold group-hover:border-gold/50 group-hover:bg-gold/10 transition-all duration-500">
        {icon}
      </div>

      <h3 className="font-heading text-xl font-bold text-light mb-3 group-hover:text-gold transition-colors duration-400">
        {title}
      </h3>

      <p className="text-sm text-light/50 leading-relaxed">{body}</p>

      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 110%, rgba(198,167,106,0.06) 0%, transparent 65%)",
        }}
      />
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   MAIN PAGE COMPONENT
══════════════════════════════════════════════════════════════════ */
export function AboutPage({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const t = dict.about;
  const isRtl = isRTL(locale);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    void fetchPublicSiteSettingsClient().then(setSiteSettings);
    const onUp = (ev: Event) => {
      const ce = ev as CustomEvent<SiteSettings>;
      if (ce.detail) setSiteSettings(ce.detail);
      else void fetchPublicSiteSettingsClient().then(setSiteSettings);
    };
    window.addEventListener(SITE_SETTINGS_UPDATED_EVENT, onUp as EventListener);
    return () =>
      window.removeEventListener(SITE_SETTINGS_UPDATED_EVENT, onUp as EventListener);
  }, []);

  const heroRef = useRef<HTMLElement>(null);
  const storyRef = useRef<HTMLElement>(null);
  const pillarsRef = useRef<HTMLElement>(null);
  const statsRef = useRef<HTMLElement>(null);
  const craftRef = useRef<HTMLElement>(null);
  const branchesRef = useRef<HTMLElement>(null);
  const socialRef = useRef<HTMLElement>(null);

  const heroInView = useInView(heroRef, { once: true, margin: "-60px" });
  const storyInView = useInView(storyRef, { once: true, margin: "-80px" });
  const pillarsInView = useInView(pillarsRef, { once: true, margin: "-80px" });
  const statsInView = useInView(statsRef, { once: true, margin: "-80px" });
  const craftInView = useInView(craftRef, { once: true, margin: "-80px" });
  const branchesInView = useInView(branchesRef, { once: true, margin: "-80px" });
  const socialInView = useInView(socialRef, { once: true, margin: "-80px" });

  const pillarIcons = [
    <svg key="p1" viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
      <line x1="12" y1="3" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="21" />
      <line x1="3" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="21" y2="12" />
    </svg>,
    <Scissors key="p2" className="w-5 h-5" strokeWidth={1.5} />,
    <svg key="p3" viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>,
  ];

  return (
    <div className="bg-primary-dark text-light overflow-x-hidden">

      {/* ══════════════════════════════════════════════════════════════
          HERO
      ══════════════════════════════════════════════════════════════ */}
      <section
        ref={heroRef}
        className="relative min-h-[80vh] flex flex-col items-center justify-center text-center overflow-hidden px-4 pt-24 pb-16"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 50% 40%, rgba(198,167,106,0.07) 0%, transparent 70%)",
          }}
        />

        {/* Decorative corner brackets */}
        {(
          [
            "top-8 left-8 border-t border-l",
            "top-8 right-8 border-t border-r",
            "bottom-8 left-8 border-b border-l",
            "bottom-8 right-8 border-b border-r",
          ] as const
        ).map((pos, i) => (
          <motion.div
            key={i}
            className={`absolute w-8 h-8 border-gold/30 ${pos}`}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={heroInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.7, delay: 0.3 + i * 0.08, ease: EASE }}
          />
        ))}

        {/* Main title */}
        <h1
          className={`font-bold text-light leading-[1.05] mb-6 ${
            isRtl
              ? "font-arabic text-4xl sm:text-5xl md:text-6xl"
              : "font-heading text-5xl sm:text-6xl md:text-7xl lg:text-8xl"
          }`}
        >
          <WordReveal
            text={t.heroTitle}
            inView={heroInView}
            stagger={0.07}
            delay={0.25}
            isRtl={isRtl}
          />
        </h1>

        {/* Scissors ornament */}
        <motion.div
          className="my-4 text-gold/35"
          initial={{ scale: 0, rotate: -45, opacity: 0 }}
          animate={heroInView ? { scale: 1, rotate: 0, opacity: 1 } : {}}
          transition={{
            duration: 0.9,
            delay: 0.55,
            type: "spring",
            stiffness: 180,
            damping: 14,
          }}
        >
          <Scissors className="w-6 h-6 mx-auto" />
        </motion.div>

        {/* Subtitle — blur-word reveal */}
        <div className="max-w-xl text-light/50 text-base md:text-lg leading-relaxed">
          <BlurWordReveal text={t.heroSubtitle} inView={heroInView} delay={0.65} isRtl={isRtl} />
        </div>

        <div className="absolute bottom-0 left-0 right-0">
          <GoldLine delay={0.9} inView={heroInView} />
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          STORY
      ══════════════════════════════════════════════════════════════ */}
      <section ref={storyRef} className="section-padding">
        <div className="container-luxury">
          <div
            className={`grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center ${
              isRtl ? "lg:grid-flow-col-dense" : ""
            }`}
          >
            {/* Left — quote */}
            <div className="relative">
              <motion.div
                className="absolute -top-8 -left-4 font-heading text-[10rem] leading-none text-gold/5 select-none pointer-events-none"
                initial={{ opacity: 0 }}
                animate={storyInView ? { opacity: 1 } : {}}
                transition={{ duration: 1.4, delay: 0.3 }}
                aria-hidden
              >
                "
              </motion.div>

              <div className="mb-8">
                <LineReveal delay={0.2} inView={storyInView}>
                  <h2
                    className={`text-3xl md:text-4xl font-bold text-light ${
                      isRtl ? "font-arabic" : "font-heading"
                    }`}
                  >
                    {t.storyTitle}
                  </h2>
                </LineReveal>
              </div>

              <GoldLine delay={0.35} inView={storyInView} />

              {/* Quote — per-glyph / per-word motion breaks Arabic shaping; RTL uses CharReveal(isRtl) */}
              <blockquote
                dir={isRtl ? "rtl" : "ltr"}
                lang={isRtl ? locale : undefined}
                className={`mt-8 text-xl md:text-2xl text-gold/80 leading-relaxed ${
                  isRtl
                    ? "font-arabic not-italic border-r-2 border-gold/30 pr-6 text-start"
                    : "font-heading italic border-l-2 border-gold/30 pl-6"
                }`}
              >
                <CharReveal
                  text={t.storyQuote}
                  inView={storyInView}
                  delay={0.55}
                  isRtl={isRtl}
                />
              </blockquote>
            </div>

            {/* Right — paragraphs with blur-word reveal */}
            <div className={`space-y-6 ${isRtl ? "font-arabic" : ""}`}>
              {[t.storyP1, t.storyP2, t.storyP3].map((para, i) => (
                <p
                  key={i}
                  className="text-light/60 leading-relaxed text-sm md:text-base"
                >
                  <BlurWordReveal
                    text={para}
                    inView={storyInView}
                    delay={0.25 + i * 0.18}
                    isRtl={isRtl}
                  />
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          STATS — animated count-up
      ══════════════════════════════════════════════════════════════ */}
      <section
        ref={statsRef}
        className="py-20 border-y border-gold/10 bg-[#080808] relative overflow-hidden"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 80% 100% at 50% 50%, rgba(198,167,106,0.04) 0%, transparent 70%)",
          }}
        />

        <div className="container-luxury relative z-10">
          <div className="grid grid-cols-3 items-center">
            {/* Stat 1 */}
            <CountUpStat
              value={t.statsBranches}
              label={t.statsBranchesLabel}
              delay={0}
              inView={statsInView}
              duration={1200}
            />

            {/* Divider + Stat 2 */}
            <div className="flex items-center justify-center gap-0">
              <motion.div
                className="h-16 w-px bg-gradient-to-b from-transparent via-gold/20 to-transparent shrink-0"
                initial={{ scaleY: 0 }}
                animate={statsInView ? { scaleY: 1 } : {}}
                transition={{ duration: 0.8, delay: 0.2 }}
              />
              <div className="flex-1">
                <CountUpStat
                  value={t.statsYears}
                  label={t.statsYearsLabel}
                  delay={0.18}
                  inView={statsInView}
                  duration={1600}
                />
              </div>
              <motion.div
                className="h-16 w-px bg-gradient-to-b from-transparent via-gold/20 to-transparent shrink-0"
                initial={{ scaleY: 0 }}
                animate={statsInView ? { scaleY: 1 } : {}}
                transition={{ duration: 0.8, delay: 0.2 }}
              />
            </div>

            {/* Stat 3 */}
            <CountUpStat
              value={t.statsClients}
              label={t.statsClientsLabel}
              delay={0.35}
              inView={statsInView}
              duration={2000}
            />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          PILLARS
      ══════════════════════════════════════════════════════════════ */}
      <section ref={pillarsRef} className="section-padding">
        <div className="container-luxury">
          <div className="text-center mb-16">
            <LineReveal delay={0.12} inView={pillarsInView}>
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-light gold-underline gold-underline-center">
                {t.pillarsTitle}
              </h2>
            </LineReveal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: t.p1Title, body: t.p1Body, icon: pillarIcons[0], delay: 0.1 },
              { title: t.p2Title, body: t.p2Body, icon: pillarIcons[1], delay: 0.25 },
              { title: t.p3Title, body: t.p3Body, icon: pillarIcons[2], delay: 0.4 },
            ].map((p, i) => (
              <PillarCard
                key={i}
                title={p.title}
                body={p.body}
                icon={p.icon}
                delay={p.delay}
                inView={pillarsInView}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          CRAFT — full-width masked reveal
      ══════════════════════════════════════════════════════════════ */}
      <section
        ref={craftRef}
        className="relative py-24 md:py-36 bg-[#060606] overflow-hidden"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 50% 80% at 50% 50%, rgba(198,167,106,0.05) 0%, transparent 60%)",
          }}
        />

        <div className="container-luxury relative z-10 text-center">
          {/* Big statement — per-line masked reveal */}
          <div
            className={`my-6 font-bold text-light leading-[1.1] ${
              isRtl
                ? "font-arabic text-3xl sm:text-4xl md:text-5xl"
                : "font-heading text-4xl sm:text-5xl md:text-6xl lg:text-7xl"
            }`}
          >
            {t.craftTitle.split(". ").map((line, i) => (
              <LineReveal
                key={i}
                delay={0.15 + i * 0.2}
                inView={craftInView}
                className="block"
              >
                <span className={i === 1 ? "text-gold" : ""}>
                  {line}
                  {i === 0 ? "." : ""}
                </span>
              </LineReveal>
            ))}
          </div>

          {/* Body — blur-word reveal */}
          <motion.p
            className="mx-auto mt-10 max-w-2xl text-light/50 text-base md:text-lg leading-relaxed"
            initial={{ opacity: 0 }}
            animate={craftInView ? { opacity: 1 } : {}}
            transition={{ duration: 0.3, delay: 0.6 }}
          >
            <BlurWordReveal text={t.craftBody} inView={craftInView} delay={0.65} isRtl={isRtl} />
          </motion.p>

          {/* Ornament */}
          <motion.div
            className="mt-12 flex items-center justify-center gap-3"
            initial={{ opacity: 0 }}
            animate={craftInView ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 1.0 }}
          >
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-gold/40" />
            <Scissors className="w-4 h-4 text-gold/40" />
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-gold/40" />
          </motion.div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          BRANCHES
      ══════════════════════════════════════════════════════════════ */}
      <section ref={branchesRef} className="section-padding bg-primary-dark">
        <div className="container-luxury">
          <div className="text-center mb-14">
            <LineReveal delay={0.12} inView={branchesInView}>
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-light gold-underline gold-underline-center">
                {t.branchesTitle}
              </h2>
            </LineReveal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {branches.map((branch, i) => (
              <motion.div
                key={branch.id}
                className="group relative border border-gold/12 bg-gradient-to-b from-secondary-dark/40 to-[#0a0a0a] overflow-hidden"
                initial={{ opacity: 0, y: 40 }}
                animate={branchesInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.8, delay: 0.1 + i * 0.15, ease: EASE }}
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
                <div className="absolute top-4 right-4 font-heading text-4xl font-bold text-gold/5 select-none">
                  0{i + 1}
                </div>

                <div className="p-6 relative z-10">
                  <h3 className="font-heading text-xl font-bold text-light mb-4 group-hover:text-gold transition-colors duration-300">
                    {branch.name}
                  </h3>

                  <div className="space-y-2 mb-6">
                    <div className="flex items-start gap-2 text-sm text-light/50">
                      <MapPin className="w-4 h-4 text-gold/50 shrink-0 mt-0.5" />
                      <span>
                        {branch.address}, {branch.city}
                      </span>
                    </div>
                    <div className="text-xs text-light/30 ml-6">
                      {resolveBranchHours(branch, siteSettings, locale)}
                    </div>
                  </div>

                  <a
                    href={branch.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-gold/70 border border-gold/25 px-4 py-2 hover:border-gold/60 hover:text-gold hover:bg-gold/5 transition-all duration-300"
                  >
                    {t.branchesDirections}
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>

                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{
                    background:
                      "radial-gradient(ellipse at 50% 100%, rgba(198,167,106,0.05) 0%, transparent 60%)",
                  }}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          SOCIAL CTA
      ══════════════════════════════════════════════════════════════ */}
      <section
        ref={socialRef}
        className="py-24 md:py-32 bg-[#060606] relative overflow-hidden border-t border-gold/10"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 60% 70% at 50% 50%, rgba(198,167,106,0.06) 0%, transparent 65%)",
          }}
        />

        {/* Ghost text */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
          aria-hidden
        >
          <motion.span
            className="font-heading font-bold text-gold/[0.025] whitespace-nowrap"
            style={{ fontSize: "clamp(6rem, 20vw, 18rem)" }}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={socialInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 1.6, ease: EASE }}
          >
            TikTok
          </motion.span>
        </div>

        <div className="container-luxury relative z-10 text-center">
          <div
            className={`my-4 font-bold text-light ${
              isRtl ? "font-arabic text-3xl md:text-4xl" : "font-heading text-4xl md:text-5xl"
            }`}
          >
            <WordReveal
              text={t.socialTitle}
              inView={socialInView}
              delay={0.12}
              stagger={0.08}
              isRtl={isRtl}
            />
          </div>

          {/* Subtitle — blur-word */}
          <p className="mt-4 max-w-lg mx-auto text-light/50 text-sm md:text-base leading-relaxed">
            <BlurWordReveal
              text={t.socialBody}
              inView={socialInView}
              delay={0.45}
              isRtl={isRtl}
            />
          </p>

          <motion.a
            href={GLOBAL_TIKTOK}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-10 inline-flex items-center gap-3 border border-gold/40 bg-gold/8 px-8 py-3.5 text-sm font-semibold uppercase tracking-widest text-gold hover:bg-gold/15 hover:border-gold/70 transition-all duration-300"
            initial={{ opacity: 0, y: 20 }}
            animate={socialInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.7, ease: EASE }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            <TikTokIcon className="w-4 h-4" />
            {t.socialCta}
          </motion.a>

          <motion.p
            className="mt-4 text-light/25 text-xs tracking-wider"
            initial={{ opacity: 0 }}
            animate={socialInView ? { opacity: 1 } : {}}
            transition={{ duration: 0.6, delay: 0.9 }}
          >
            @yasirelma
          </motion.p>
        </div>
      </section>
    </div>
  );
}
