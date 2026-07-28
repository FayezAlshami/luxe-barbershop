export type { SiteText } from "@/lib/site-text";

export type PhoneType = "mobile" | "landline";
export type ContactSlot = 1 | 2;

export interface Service {
  id: string;
  slug: string;
  category: "haircuts" | "beard" | "packages";
  name: string;
  description: string;
  price: number;
  currency: string;
  duration: number;
  popular?: boolean;
  image?: string;
}

export type PublicSocialAccount = {
  id: string;
  branch_id: string | null;
  platform: string;
  url: string;
  username: string;
  label: string;
  sort_order: number;
  is_active: boolean;
};

export type OperatingHourDay = {
  day_of_week: number;
  opens_at: string;
  closes_at: string;
  is_closed: boolean;
};

export type PublicBranch = {
  /** Branch slug (public identifier). */
  id: string;
  uuid: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  map_url: string | null;
  hero_image_url: string | null;
  phone_1: string | null;
  phone_1_type: PhoneType | null;
  phone_2: string | null;
  phone_2_type: PhoneType | null;
  whatsapp_slot: ContactSlot | null;
  footer_primary_slot: ContactSlot | null;
  hours_display: string;
  operating_hours: OperatingHourDay[];
  social_accounts: PublicSocialAccount[];
};

/** Legacy camelCase branch shape used by older UI helpers. */
export interface Branch {
  id: string;
  uuid?: string;
  slug?: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  mapUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  image: string;
  hours: string;
}

export interface GalleryImage {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  category: "interior" | "haircut" | "tools" | "atmosphere";
  object_fit?: "cover" | "contain";
}

export interface BookingState {
  service: Service | null;
  date: string;
  time: string;
  branch: Branch | null;
}
