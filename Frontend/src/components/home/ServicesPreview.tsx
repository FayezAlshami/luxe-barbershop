"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { getFeaturedServices } from "@/lib/data/services";
import { fetchPublicServices } from "@/lib/api/services-public";
import { ServiceCard } from "@/components/services/ServiceCard";
import type { Locale, Dictionary, Service } from "@/types";

interface ServicesPreviewProps {
  locale: Locale;
  dict: Dictionary;
  /** From SSR — skips client fetch when defined. */
  initialServices?: Service[] | null;
}

function pickFeatured(all: Service[]): Service[] {
  const popular = all.filter((s) => s.popular);
  const rest = all.filter((s) => !s.popular);
  return [...popular, ...rest].slice(0, 6);
}

export function ServicesPreview({
  locale,
  dict,
  initialServices,
}: ServicesPreviewProps) {
  const [featured, setFeatured] = useState<Service[]>(() => {
    if (initialServices?.length) return pickFeatured(initialServices);
    return getFeaturedServices();
  });

  useEffect(() => {
    if (initialServices !== undefined) return;
    let cancelled = false;
    (async () => {
      const all = await fetchPublicServices();
      if (cancelled || !all?.length) return;
      setFeatured(pickFeatured(all));
    })();
    return () => {
      cancelled = true;
    };
  }, [initialServices]);

  return (
    <section className="section-padding bg-primary-dark relative overflow-hidden">
      {/* Subtle background texture */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #c6a76a 0px, #c6a76a 1px, transparent 1px, transparent 50px)",
        }}
      />

      <div className="container-luxury relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16">
          <motion.h2
            className="font-heading text-4xl md:text-5xl font-bold text-light mb-4 gold-underline gold-underline-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {dict.services.title}
          </motion.h2>
          <motion.p
            className="text-light/60 mt-6 max-w-xl mx-auto"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {dict.services.subtitle}
          </motion.p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          {featured.map((service, i) => (
            <ServiceCard
              key={service.id}
              service={service}
              locale={locale}
              dict={dict}
              index={i}
            />
          ))}
        </div>

        {/* View All */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Link
            href={`/${locale}/services`}
            className="inline-flex items-center gap-2 text-gold hover:text-gold-light text-sm font-medium tracking-wider uppercase transition-colors duration-200 group"
          >
            {dict.services.viewAll}
            <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
