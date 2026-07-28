"use client";

import { useEffect, useState } from "react";
import { resolveBranchHours } from "@/lib/branch-hours";
import {
  resolveInstanceFooterContact,
  telHref,
  whatsappHref,
  type BranchPhoneLine,
} from "@/lib/branch-contact";
import { getInstancePublicBranch } from "@/lib/branch-instance";
import {
  BRANCHES_UPDATED_EVENT,
  fetchPublicBranchesClient,
  resolvePublicBranches,
} from "@/lib/api/branches-public";
import type { PublicBranch, SiteText } from "@/types";

function lineLabel(
  line: BranchPhoneLine,
  branches: SiteText["branches"],
): string {
  return line.type === "landline" ? branches.landline : branches.phone;
}

export function FooterContactSection({
  contact,
  branchesCopy,
  initialBranches,
}: {
  contact: SiteText["contact"];
  branchesCopy: SiteText["branches"];
  initialBranches?: PublicBranch[] | null;
}) {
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

  const instanceBranch = getInstancePublicBranch(branchList);
  const footerContact = resolveInstanceFooterContact(instanceBranch);

  return (
    <ul className="space-y-3">
      {footerContact.lines.map((line) => (
        <li key={line.slot}>
          {footerContact.lines.length > 1 ? (
            <div className="text-sm">
              <span className="text-light/40 text-[10px] uppercase tracking-wider">
                {lineLabel(line, branchesCopy)}:{" "}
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
      {footerContact.whatsappNumber ? (
        <li>
          <a
            href={whatsappHref(footerContact.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-light/60 hover:text-gold text-sm transition-colors duration-200"
          >
            {contact.whatsapp}
          </a>
        </li>
      ) : null}
      <li className="pt-2">
        <p className="text-light/50 text-xs leading-relaxed">
          {resolveBranchHours(instanceBranch)}
        </p>
      </li>
    </ul>
  );
}
