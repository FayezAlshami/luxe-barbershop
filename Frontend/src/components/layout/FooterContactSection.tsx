"use client";

import { useEffect, useState } from "react";
import {
  resolveBranchHours,
} from "@/lib/branch-hours";
import {
  resolveInstanceFooterContact,
  telHref,
  whatsappHref,
  type BranchPhoneLine,
} from "@/lib/branch-contact";
import { getInstanceBranch } from "@/lib/branch-instance";
import {
  fetchPublicSiteSettingsClient,
  SITE_SETTINGS_UPDATED_EVENT,
  type SiteSettings,
} from "@/lib/api/site-settings";
import type { Dictionary, Locale } from "@/types";

function lineLabel(line: BranchPhoneLine, dict: Dictionary): string {
  return line.type === "landline"
    ? dict.branches.landline
    : dict.branches.phone;
}

export function FooterContactSection({
  locale,
  dict,
  initialSettings,
}: {
  locale: Locale;
  dict: Dictionary;
  initialSettings?: SiteSettings | null;
}) {
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(
    initialSettings ?? null,
  );
  const instanceBranch = getInstanceBranch();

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

  const contact = resolveInstanceFooterContact(siteSettings, instanceBranch);

  return (
    <ul className="space-y-3">
      {contact.lines.map((line) => (
        <li key={line.slot}>
          {contact.lines.length > 1 ? (
            <div className="text-sm">
              <span className="text-light/40 text-[10px] uppercase tracking-wider">
                {lineLabel(line, dict)}:{" "}
              </span>
              <a
                href={telHref(line.number)}
                className="text-light/60 hover:text-gold transition-colors duration-200"
              >
                {line.number}
              </a>
            </div>
          ) : (
            <a
              href={telHref(line.number)}
              className="text-light/60 hover:text-gold text-sm transition-colors duration-200"
            >
              {line.number}
            </a>
          )}
        </li>
      ))}
      {contact.whatsappNumber ? (
        <li>
          <a
            href={whatsappHref(contact.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-light/60 hover:text-gold text-sm transition-colors duration-200"
          >
            {dict.contact.whatsapp}
          </a>
        </li>
      ) : null}
      <li className="pt-2">
        <p className="text-light/50 text-xs leading-relaxed">
          {resolveBranchHours(instanceBranch, siteSettings, locale)}
        </p>
      </li>
    </ul>
  );
}
