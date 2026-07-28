"use client";

import { useEffect, useState } from "react";
import { getInstancePublicBranch } from "@/lib/branch-instance";
import { resolveInstanceFooterContact } from "@/lib/branch-contact";
import { fetchPublicBranchesClient, resolvePublicBranches } from "@/lib/api/branches-public";
import { buildDirectWhatsAppUrl } from "@/lib/whatsapp";

type Props = {
  title: string;
  subtitle: string;
  bookLabel: string;
};

export function ServicesBottomCta({ title, subtitle, bookLabel }: Props) {
  const [branchList, setBranchList] = useState(() => resolvePublicBranches(null));

  useEffect(() => {
    void fetchPublicBranchesClient().then((data) => {
      if (data?.length) setBranchList(resolvePublicBranches(data));
    });
  }, []);

  const wa = resolveInstanceFooterContact(
    getInstancePublicBranch(branchList),
  ).whatsappNumber;

  return (
    <section className="border-t border-white/10 bg-secondary-dark/20 py-20">
      <div className="container-luxury text-center">
        <h2 className="mb-4 text-3xl font-bold text-light md:text-4xl font-heading">
          {title}
        </h2>
        <p className="mx-auto mb-8 max-w-lg text-light/60">{subtitle}</p>
        <a
          href={buildDirectWhatsAppUrl(wa)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-gold px-10 py-4 text-sm font-semibold uppercase tracking-wider text-primary-dark transition-all duration-300 gold-glow hover:bg-gold-light"
        >
          {bookLabel}
        </a>
      </div>
    </section>
  );
}
