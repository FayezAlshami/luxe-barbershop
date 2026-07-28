import { socialLinksForBranch } from "@/lib/data/branch-social";
import type { Branch } from "@/types";

export const branches: Branch[] = [
  {
    id: "maarssen",
    name: "Maarssen",
    address: "Kaatsbaan 13",
    city: "Maarssen, 3601 EA",
    phone: "+31 6 24151022",
    mapUrl:
      "https://www.google.com/maps/search/?api=1&query=Kaatsbaan%2013%2C%203601%20EA%20Maarssen",
    instagramUrl: socialLinksForBranch("maarssen").instagram,
    facebookUrl: socialLinksForBranch("maarssen").facebook,
    image:
      "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&q=80",
    hours: "Mon–Sat: 9:00–19:00 | Sun: 12:00–19:00",
  },
  {
    id: "dordrecht",
    name: "Dordrecht",
    address: "Admiraalsplein 11",
    city: "Dordrecht, 3317 BA",
    phone: "+31 6 24151022",
    mapUrl:
      "https://www.google.com/maps/search/?api=1&query=Admiraalsplein%2011%2C%203317%20BA%20Dordrecht",
    instagramUrl: socialLinksForBranch("dordrecht").instagram,
    facebookUrl: socialLinksForBranch("dordrecht").facebook,
    image: "/branches/dordrechtPhoto.jpeg",
    hours: "Mon–Sat: 9:00–19:00 | Sun: 10:00–19:00",
  },
  {
    id: "breukelen",
    name: "Breukelen",
    address: "Straatweg 88",
    city: "Breukelen, 3621 BS",
    phone: "+31 6 24151022",
    mapUrl:
      "https://www.google.com/maps/search/?api=1&query=Straatweg%2088%2C%203621%20BS%20Breukelen",
    instagramUrl: socialLinksForBranch("breukelen").instagram,
    facebookUrl: socialLinksForBranch("breukelen").facebook,
    image: "/branches/breukelenPhoto.jpeg",
    hours: "Tue–Sat: 9:00–19:00 | Mon: 12:00–19:00 | Sun: Closed",
  },
];

export const getDefaultBranch = () => branches[0];

/** Google Maps embed (iframe) — geocodes by full address; updates per selected branch */
export function getBranchMapEmbedSrc(branch: Branch): string {
  const q = `${branch.address}, ${branch.city}, Netherlands`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed&z=17&hl=en`;
}
