import type { Branch, OperatingHourDay, PublicBranch } from "@/types";
import { isPublicBranch } from "@/lib/branch-contact";
import { operatingHourDayLabel } from "@/lib/api/branches-public";

export type BranchHoursRecord = string;

export function hoursFromBranch(branch: Branch | PublicBranch): BranchHoursRecord {
  if (isPublicBranch(branch)) return branch.hours_display;
  return branch.hours;
}

export function resolveBranchHours(branch: Branch | PublicBranch): string {
  return hoursFromBranch(branch);
}

export function hoursDraftForBranch(branch: PublicBranch): BranchHoursRecord {
  return branch.hours_display?.trim() || "";
}

export function defaultWeeklyHoursDraft(): OperatingHourDay[] {
  return Array.from({ length: 7 }, (_, day) => ({
    day_of_week: day,
    opens_at: day === 0 ? "" : "09:00",
    closes_at: day === 0 ? "" : "19:00",
    is_closed: day === 0,
  }));
}

export function normalizeWeeklyHours(
  hours: OperatingHourDay[] | undefined,
): OperatingHourDay[] {
  const byDay = new Map(
    (hours ?? []).map((h) => [h.day_of_week, h] as const),
  );
  return Array.from({ length: 7 }, (_, day) => {
    const row = byDay.get(day);
    if (!row) {
      return {
        day_of_week: day,
        opens_at: "",
        closes_at: "",
        is_closed: true,
      };
    }
    return {
      day_of_week: day,
      opens_at: row.opens_at ?? "",
      closes_at: row.closes_at ?? "",
      is_closed: Boolean(row.is_closed),
    };
  });
}

export type WeeklyHoursPayloadDay = {
  day_of_week: number;
  opens_at: string | null;
  closes_at: string | null;
  is_closed: boolean;
};

export function weeklyHoursToPayload(days: OperatingHourDay[]): WeeklyHoursPayloadDay[] {
  return normalizeWeeklyHours(days).map((d) => ({
    day_of_week: d.day_of_week,
    opens_at: d.is_closed ? null : d.opens_at || null,
    closes_at: d.is_closed ? null : d.closes_at || null,
    is_closed: d.is_closed,
  }));
}

export { operatingHourDayLabel };
