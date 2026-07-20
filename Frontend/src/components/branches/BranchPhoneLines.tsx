import { Phone } from "lucide-react";
import {
  resolveBranchContact,
  telHref,
  type BranchPhoneLine,
} from "@/lib/branch-contact";
import type { SiteSettings } from "@/lib/api/site-settings";
import type { Branch, Dictionary } from "@/types";

type BranchPhoneLinesProps = {
  branch: Branch;
  siteSettings: SiteSettings | null | undefined;
  dict: Dictionary;
  className?: string;
  iconClassName?: string;
  linkClassName?: string;
};

function lineLabel(line: BranchPhoneLine, dict: Dictionary): string {
  return line.type === "landline"
    ? dict.branches.landline
    : dict.branches.phone;
}

export function BranchPhoneLines({
  branch,
  siteSettings,
  dict,
  className = "space-y-2",
  iconClassName = "w-3.5 h-3.5 text-gold flex-shrink-0",
  linkClassName = "hover:text-gold transition-colors duration-300",
}: BranchPhoneLinesProps) {
  const { lines } = resolveBranchContact(branch, siteSettings);
  if (!lines.length) return null;

  if (lines.length === 1) {
    const line = lines[0]!;
    return (
      <div className={`flex items-center gap-2.5 text-light/60 text-sm ${className}`}>
        <Phone className={iconClassName} />
        <a href={telHref(line.number)} className={linkClassName}>
          {line.number}
        </a>
      </div>
    );
  }

  return (
    <div className={className}>
      {lines.map((line) => (
        <div
          key={line.slot}
          className="flex items-center gap-2.5 text-light/60 text-sm"
        >
          <Phone className={iconClassName} />
          <span className="text-light/40 text-[10px] uppercase tracking-wider">
            {lineLabel(line, dict)}:
          </span>
          <a href={telHref(line.number)} className={linkClassName}>
            {line.number}
          </a>
        </div>
      ))}
    </div>
  );
}
