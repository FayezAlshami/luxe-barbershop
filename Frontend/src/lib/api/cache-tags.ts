/** Next.js cache tags — kept in sync with Backend `PublicContentCache::frontendTagsForGroup()`. */
export const CACHE_TAGS = {
  services: "services",
  gallery: "gallery",
  reviews: "reviews",
  settings: "settings",
  closedDays: "closed-days",
  home: "home",
  layout: "layout",
  booking: "booking",
  availability: "availability",
} as const;

/** Fallback ISR window when tag revalidation is unavailable (seconds). */
export const PUBLIC_CONTENT_REVALIDATE = 86_400;

export function taggedFetchInit(...tags: string[]): RequestInit {
  return {
    next: {
      tags: [...new Set(tags)],
      revalidate: PUBLIC_CONTENT_REVALIDATE,
    },
  };
}
